using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;

namespace Clinic.Tests;

public record Auth(string Token, string Email, string FullName, string Role);
public record DoctorRow(int Id, string Name, List<string> AvailableSlots, List<int> WorkingDays, int ClinicId);
public record ApptRow(int Id, string PatientName, string Status, string Date, string TimeSlot);

public class Factory : WebApplicationFactory<Program>
{
    public Factory()
    {
        // Optional: run the whole suite against a real PostgreSQL (TEST_DATABASE_URL=postgresql://user:pw@host:port/db).
        var pg = Environment.GetEnvironmentVariable("TEST_DATABASE_URL");
        if (!string.IsNullOrEmpty(pg))
        {
            Environment.SetEnvironmentVariable("DATABASE_URL", pg);
            Environment.SetEnvironmentVariable("DATABASE_SSL", "false");
        }
    }

    protected override void ConfigureWebHost(Microsoft.AspNetCore.Hosting.IWebHostBuilder b)
    {
        b.UseEnvironment("Development");
        b.ConfigureAppConfiguration((_, c) => c.AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["InMemoryDbName"] = "tests-" + Guid.NewGuid(),
            ["AuthRateLimit"] = "1000",
        }));
    }
}

public class ApiTests : IClassFixture<Factory>
{
    private readonly Factory _f;
    public ApiTests(Factory f) => _f = f;

    private HttpClient Client(string? token = null)
    {
        var c = _f.CreateClient();
        if (token != null) c.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return c;
    }

    private async Task<Auth> Login(string email, string pw = "Demo#12345")
    {
        var r = await Client().PostAsJsonAsync("/api/auth/login", new { email, password = pw });
        r.EnsureSuccessStatusCode();
        return (await r.Content.ReadFromJsonAsync<Auth>())!;
    }

    private async Task<Auth> NewPatient(string name)
    {
        var email = $"{Guid.NewGuid():N}@test.com";
        var r = await Client().PostAsJsonAsync("/api/auth/register",
            new { email, fullName = name, phone = "01012345678", password = "Passw0rdOK", age = 30, gender = "Male", acceptTerms = true });
        r.EnsureSuccessStatusCode();
        return (await r.Content.ReadFromJsonAsync<Auth>())!;
    }

    /// <summary>Next date (within 10 days) that falls on a working day of the doctor.</summary>
    private static string NextWorkingDate(DoctorRow d, int skip = 0)
    {
        var date = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(2 + skip);
        while (!d.WorkingDays.Contains((int)date.DayOfWeek)) date = date.AddDays(1);
        return date.ToString("yyyy-MM-dd");
    }

    private async Task<DoctorRow> FirstDoctor() =>
        (await Client().GetFromJsonAsync<List<DoctorRow>>("/api/doctors"))![0];

    [Fact]
    public async Task Public_catalog_endpoints_work()
    {
        var c = Client();
        foreach (var url in new[] { "/api/doctors", "/api/doctors/departments", "/api/clinics" })
            Assert.Equal(HttpStatusCode.OK, (await c.GetAsync(url)).StatusCode);
        var d = await FirstDoctor();
        Assert.Equal(HttpStatusCode.OK, (await c.GetAsync($"/api/doctors/{d.Id}/booked-slots?date=2030-01-01")).StatusCode);
    }

    [Fact]
    public async Task Health_is_public() =>
        Assert.Equal(HttpStatusCode.OK, (await Client().GetAsync("/health")).StatusCode);

    [Fact]
    public async Task Appointments_require_login() =>
        Assert.Equal(HttpStatusCode.Unauthorized, (await Client().GetAsync("/api/appointments")).StatusCode);

    [Fact]
    public async Task Register_rejects_weak_password_and_missing_terms()
    {
        var weak = await Client().PostAsJsonAsync("/api/auth/register",
            new { email = "weak@test.com", fullName = "Weak", phone = "01012345678", password = "abcdefgh", acceptTerms = true });
        Assert.Equal(HttpStatusCode.BadRequest, weak.StatusCode);
        var noTerms = await Client().PostAsJsonAsync("/api/auth/register",
            new { email = "nt@test.com", fullName = "No Terms", phone = "01012345678", password = "Passw0rdOK", acceptTerms = false });
        Assert.Equal(HttpStatusCode.BadRequest, noTerms.StatusCode);
    }

    [Fact]
    public async Task Duplicate_email_is_rejected()
    {
        var p = await NewPatient("Dup");
        var r = await Client().PostAsJsonAsync("/api/auth/register",
            new { email = p.Email, fullName = "Dup2", phone = "01012345678", password = "Passw0rdOK", acceptTerms = true });
        Assert.Equal(HttpStatusCode.Conflict, r.StatusCode);
    }

    [Fact]
    public async Task Wrong_password_is_unauthorized_and_locks_after_five_tries()
    {
        var p = await NewPatient("Lock");
        for (int i = 0; i < 5; i++)
            Assert.Equal(HttpStatusCode.Unauthorized, (await Client().PostAsJsonAsync("/api/auth/login", new { email = p.Email, password = "nope" + i })).StatusCode);
        var locked = await Client().PostAsJsonAsync("/api/auth/login", new { email = p.Email, password = "Passw0rdOK" });
        Assert.Equal((HttpStatusCode)429, locked.StatusCode);
    }

    [Fact]
    public async Task Booking_works_then_same_slot_conflicts()
    {
        var d = await FirstDoctor();
        var date = NextWorkingDate(d, 3);
        var slot = d.AvailableSlots[0];
        var a = await NewPatient("Alice"); var b = await NewPatient("Bob");
        var first = await Client(a.Token).PostAsJsonAsync("/api/appointments", new { doctorId = d.Id, date, timeSlot = slot, reason = "Check-up" });
        Assert.Equal(HttpStatusCode.Created, first.StatusCode);
        var second = await Client(b.Token).PostAsJsonAsync("/api/appointments", new { doctorId = d.Id, date, timeSlot = slot, reason = "Check-up" });
        Assert.Equal(HttpStatusCode.Conflict, second.StatusCode);
    }

    [Fact]
    public async Task Booking_in_the_past_or_off_slot_is_rejected()
    {
        var d = await FirstDoctor();
        var p = await NewPatient("Past");
        var past = await Client(p.Token).PostAsJsonAsync("/api/appointments",
            new { doctorId = d.Id, date = DateTime.UtcNow.AddDays(-2).ToString("yyyy-MM-dd"), timeSlot = d.AvailableSlots[0], reason = "x1" });
        Assert.Equal(HttpStatusCode.BadRequest, past.StatusCode);
        var offSlot = await Client(p.Token).PostAsJsonAsync("/api/appointments",
            new { doctorId = d.Id, date = NextWorkingDate(d), timeSlot = "03:15", reason = "x1" });
        Assert.Equal(HttpStatusCode.BadRequest, offSlot.StatusCode);
    }

    [Fact]
    public async Task Patients_only_see_their_own_appointments_and_cannot_cancel_others()
    {
        var d = await FirstDoctor();
        var a = await NewPatient("Ann"); var b = await NewPatient("Ben");
        var created = await Client(a.Token).PostAsJsonAsync("/api/appointments",
            new { doctorId = d.Id, date = NextWorkingDate(d, 5), timeSlot = d.AvailableSlots[1], reason = "Headache" });
        var appt = (await created.Content.ReadFromJsonAsync<ApptRow>())!;

        var bList = await Client(b.Token).GetFromJsonAsync<List<ApptRow>>("/api/appointments");
        Assert.Empty(bList!);
        Assert.Equal(HttpStatusCode.NotFound, (await Client(b.Token).PostAsync($"/api/appointments/{appt.Id}/cancel", null)).StatusCode);

        var aList = await Client(a.Token).GetFromJsonAsync<List<ApptRow>>("/api/appointments");
        Assert.Single(aList!);
        Assert.Equal(HttpStatusCode.NoContent, (await Client(a.Token).PostAsync($"/api/appointments/{appt.Id}/cancel", null)).StatusCode);
    }

    [Fact]
    public async Task Patient_cannot_use_admin_or_doctor_endpoints()
    {
        var p = await NewPatient("Nope");
        Assert.Equal(HttpStatusCode.Forbidden, (await Client(p.Token).GetAsync("/api/admin/users")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await Client(p.Token).GetAsync("/api/admin/audit")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await Client(p.Token).PostAsync("/api/appointments/1/complete", null)).StatusCode);
    }

    [Fact]
    public async Task Doctor_sees_only_own_patients_and_can_complete()
    {
        var doc = await Login("doctor@carepoint.demo");
        var mine = await Client(doc.Token).GetFromJsonAsync<List<ApptRow>>("/api/appointments?status=Upcoming");
        Assert.NotEmpty(mine!);
        var all = await Client((await Login("admin@carepoint.demo")).Token).GetFromJsonAsync<List<ApptRow>>("/api/appointments");
        Assert.True(all!.Count > mine!.Count);
        var r = await Client(doc.Token).PostAsJsonAsync($"/api/appointments/{mine[0].Id}/complete", new { notes = "All good" });
        Assert.Equal(HttpStatusCode.NoContent, r.StatusCode);
    }

    [Fact]
    public async Task Admin_can_create_doctor_and_it_is_audited()
    {
        var admin = await Login("admin@carepoint.demo");
        var c = Client(admin.Token);
        var clinics = await c.GetFromJsonAsync<List<DoctorRow>>("/api/admin/clinics");
        var res = await c.PostAsJsonAsync("/api/admin/doctors", new
        {
            name = "Dr. Test Doctor", specialty = "Cardiology", clinicId = clinics![0].Id, yearsExperience = 5, consultationFee = 200,
            availableSlots = new[] { "09:00", "09:30" }, workingDays = new[] { 0, 1, 2 }, isActive = true,
            loginEmail = "newdoc@test.com", loginPassword = "Passw0rdOK",
        });
        Assert.Equal(HttpStatusCode.Created, res.StatusCode);
        var login = await Client().PostAsJsonAsync("/api/auth/login", new { email = "newdoc@test.com", password = "Passw0rdOK" });
        Assert.Equal(HttpStatusCode.OK, login.StatusCode);
        var audit = await c.GetStringAsync("/api/admin/audit");
        Assert.Contains("DoctorCreated", audit);
    }

    [Fact]
    public async Task Admin_validation_rejects_bad_slots()
    {
        var c = Client((await Login("admin@carepoint.demo")).Token);
        var res = await c.PostAsJsonAsync("/api/admin/doctors", new
        {
            name = "Dr. Bad Slots", specialty = "X", clinicId = 1, yearsExperience = 1, consultationFee = 1,
            availableSlots = new[] { "25:99" }, workingDays = new[] { 1 },
        });
        Assert.Equal(HttpStatusCode.BadRequest, res.StatusCode);
    }

    [Fact]
    public async Task Notifications_are_recorded_even_without_providers()
    {
        var d = await FirstDoctor();
        var p = await NewPatient("Notify");
        await Client(p.Token).PostAsJsonAsync("/api/appointments", new { doctorId = d.Id, date = NextWorkingDate(d, 7), timeSlot = d.AvailableSlots[2], reason = "Check-up" });
        var log = await Client((await Login("admin@carepoint.demo")).Token).GetStringAsync("/api/admin/notifications");
        Assert.Contains("NotConfigured", log);
    }
}

using Clinic.Api.Domain;
using Clinic.Api.Dtos;
using Clinic.Api.Infrastructure;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Clinic.Api.Controllers;

[ApiController]
[Authorize(Roles = Roles.Admin)]
[Route("api/admin")]
public class AdminController : ControllerBase
{
    private static readonly string[] Colors = { "#6c5ce7", "#00b894", "#e17055", "#0984e3", "#d63031", "#fdcb6e", "#5f8df7", "#a55eea" };

    private readonly ClinicDbContext _db;
    private readonly AuditService _audit;
    public AdminController(ClinicDbContext db, AuditService audit) { _db = db; _audit = audit; }

    // ---- Doctors ----
    [HttpGet("doctors")]
    public async Task<List<DoctorDto>> Doctors() =>
        (await _db.Doctors.Include(d => d.Clinic).OrderBy(d => d.Name).ToListAsync()).Select(d => d.ToDto()).ToList();

    [HttpPost("doctors")]
    public async Task<ActionResult<DoctorDto>> CreateDoctor(DoctorUpsertRequest req)
    {
        var clinic = await _db.Clinics.FindAsync(req.ClinicId);
        if (clinic is null) return BadRequest(new { error = "Clinic not found" });
        var slotError = ValidateSlots(req);
        if (slotError is not null) return BadRequest(new { error = slotError });

        var doctor = new Doctor { AvatarColor = Colors[Random.Shared.Next(Colors.Length)], Rating = 5.0 };
        Apply(doctor, req);
        if (!string.IsNullOrWhiteSpace(req.LoginEmail))
        {
            var email = req.LoginEmail.Trim().ToLowerInvariant();
            if (string.IsNullOrWhiteSpace(req.LoginPassword) || Helpers.PasswordProblem(req.LoginPassword) is not null)
                return BadRequest(new { error = "Doctor login needs a password of 8+ characters with letters and numbers" });
            if (await _db.Users.AnyAsync(u => u.Email == email)) return Conflict(new { error = "That login email is already used" });
            doctor.User = new User { Email = email, FullName = req.Name, Role = Roles.Doctor, TermsAcceptedAt = DateTime.UtcNow,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.LoginPassword) };
        }
        _db.Doctors.Add(doctor);
        await _db.SaveChangesAsync();
        _audit.Add(User, "DoctorCreated", "Doctor", doctor.Id.ToString(), doctor.Name);
        await _db.SaveChangesAsync();
        doctor.Clinic = clinic;
        return Created($"/api/admin/doctors/{doctor.Id}", doctor.ToDto());
    }

    [HttpPut("doctors/{id:int}")]
    public async Task<ActionResult<DoctorDto>> UpdateDoctor(int id, DoctorUpsertRequest req)
    {
        var doctor = await _db.Doctors.Include(d => d.Clinic).FirstOrDefaultAsync(d => d.Id == id);
        if (doctor is null) return NotFound();
        var clinic = await _db.Clinics.FindAsync(req.ClinicId);
        if (clinic is null) return BadRequest(new { error = "Clinic not found" });
        var slotError = ValidateSlots(req);
        if (slotError is not null) return BadRequest(new { error = slotError });
        Apply(doctor, req);
        doctor.Clinic = clinic;
        _audit.Add(User, "DoctorUpdated", "Doctor", id.ToString(), doctor.Name);
        await _db.SaveChangesAsync();
        return doctor.ToDto();
    }

    /// <summary>Doctors are deactivated, never deleted, so appointment history stays intact.</summary>
    [HttpDelete("doctors/{id:int}")]
    public async Task<IActionResult> DeactivateDoctor(int id)
    {
        var doctor = await _db.Doctors.FindAsync(id);
        if (doctor is null) return NotFound();
        doctor.IsActive = false;
        _audit.Add(User, "DoctorDeactivated", "Doctor", id.ToString(), doctor.Name);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    private static string? ValidateSlots(DoctorUpsertRequest r)
    {
        if (r.AvailableSlots.Any(s => !System.Text.RegularExpressions.Regex.IsMatch(s, Rx.Slot))) return "Slots must look like 09:30";
        if (r.WorkingDays.Any(d => d < 0 || d > 6)) return "Working days must be 0-6";
        return null;
    }

    private static void Apply(Doctor d, DoctorUpsertRequest r)
    {
        d.Name = r.Name.Trim(); d.Specialty = r.Specialty.Trim(); d.Bio = r.Bio?.Trim() ?? "";
        d.ClinicId = r.ClinicId; d.YearsExperience = r.YearsExperience; d.ConsultationFee = r.ConsultationFee;
        d.AvailableSlots = r.AvailableSlots.Distinct().OrderBy(s => s).ToList();
        d.WorkingDays = r.WorkingDays.Distinct().OrderBy(x => x).ToList();
        d.IsActive = r.IsActive;
    }

    // ---- Clinics ----
    [HttpGet("clinics")]
    public async Task<List<ClinicDto>> Clinics() =>
        (await _db.Clinics.OrderBy(c => c.Name).ToListAsync())
        .Select(c => new ClinicDto(c.Id, c.Name, c.Area, c.Address, c.Phone, c.Lat, c.Lng, new(), c.IsActive)).ToList();

    [HttpPost("clinics")]
    public async Task<ActionResult<ClinicDto>> CreateClinic(ClinicUpsertRequest req)
    {
        var c = new ClinicBranch();
        ApplyClinic(c, req);
        _db.Clinics.Add(c);
        await _db.SaveChangesAsync();
        _audit.Add(User, "ClinicCreated", "Clinic", c.Id.ToString(), c.Name);
        await _db.SaveChangesAsync();
        return Created($"/api/admin/clinics/{c.Id}", new ClinicDto(c.Id, c.Name, c.Area, c.Address, c.Phone, c.Lat, c.Lng, new(), c.IsActive));
    }

    [HttpPut("clinics/{id:int}")]
    public async Task<ActionResult<ClinicDto>> UpdateClinic(int id, ClinicUpsertRequest req)
    {
        var c = await _db.Clinics.FindAsync(id);
        if (c is null) return NotFound();
        ApplyClinic(c, req);
        _audit.Add(User, "ClinicUpdated", "Clinic", id.ToString(), c.Name);
        await _db.SaveChangesAsync();
        return new ClinicDto(c.Id, c.Name, c.Area, c.Address, c.Phone, c.Lat, c.Lng, new(), c.IsActive);
    }

    private static void ApplyClinic(ClinicBranch c, ClinicUpsertRequest r)
    {
        c.Name = r.Name.Trim(); c.Area = r.Area.Trim(); c.Address = r.Address?.Trim() ?? ""; c.Phone = r.Phone ?? "";
        c.Lat = r.Lat; c.Lng = r.Lng; c.IsActive = r.IsActive;
    }

    // ---- Users, audit, notifications ----
    [HttpGet("users")]
    public async Task<List<UserDto>> Users() =>
        await _db.Users.OrderBy(u => u.Role).ThenBy(u => u.FullName)
            .Select(u => new UserDto(u.Id, u.Email, u.FullName, u.Phone, u.Role, u.IsActive, u.CreatedAt)).Take(500).ToListAsync();

    [HttpPost("users/{id:int}/active")]
    public async Task<IActionResult> SetActive(int id, [FromQuery] bool value)
    {
        if (id == User.UserId()) return BadRequest(new { error = "You cannot deactivate your own account" });
        var u = await _db.Users.FindAsync(id);
        if (u is null) return NotFound();
        u.IsActive = value;
        _audit.Add(User, value ? "UserActivated" : "UserDeactivated", "User", id.ToString(), u.Email);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpGet("audit")]
    public async Task<List<AuditDto>> Audit() =>
        await _db.AuditLogs.OrderByDescending(a => a.At).Take(200)
            .Select(a => new AuditDto(a.Id, a.At, a.UserEmail, a.Action, a.Entity, a.EntityId, a.Details)).ToListAsync();

    [HttpGet("notifications")]
    public async Task<List<NotificationDto>> Notifications() =>
        await _db.Notifications.OrderByDescending(n => n.At).Take(200)
            .Select(n => new NotificationDto(n.Id, n.At, n.Channel, n.Recipient, n.Subject, n.Status, n.Error)).ToListAsync();
}

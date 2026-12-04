using System.Security.Claims;
using Clinic.Api.Domain;
using Clinic.Api.Dtos;

namespace Clinic.Api.Infrastructure;

public static class Helpers
{
    /// <summary>Clinic hours are Cairo time.</summary>
    public static readonly TimeZoneInfo Cairo = FindCairo();
    private static TimeZoneInfo FindCairo()
    {
        try { return TimeZoneInfo.FindSystemTimeZoneById("Africa/Cairo"); }
        catch { return TimeZoneInfo.CreateCustomTimeZone("Cairo", TimeSpan.FromHours(2), "Cairo", "Cairo"); }
    }
    public static DateTime NowCairo() => TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, Cairo);
    public static DateOnly TodayCairo() => DateOnly.FromDateTime(NowCairo());

    public static int UserId(this ClaimsPrincipal p) => int.Parse(p.FindFirstValue(ClaimTypes.NameIdentifier)!);
    public static string Email(this ClaimsPrincipal p) => p.FindFirstValue(ClaimTypes.Email) ?? "";

    public static DoctorDto ToDto(this Doctor d) =>
        new(d.Id, d.Name, d.Specialty, d.Bio, d.AvatarColor, d.YearsExperience, d.Rating, d.ConsultationFee,
            d.AvailableSlots, d.WorkingDays, d.ClinicId, d.Clinic?.Name ?? "", d.IsActive);

    public static AppointmentDto ToDto(this Appointment a) =>
        new(a.Id, a.Doctor!.ToDto(), a.Patient!.FullName, a.Patient.Phone, a.Date.ToString("yyyy-MM-dd"),
            a.TimeSlot, a.Reason, a.Status.ToString(), a.DoctorNotes, a.Fee);

    public static string? PasswordProblem(string pw)
    {
        if (pw.Length < 8) return "Password must be at least 8 characters";
        if (!pw.Any(char.IsLetter) || !pw.Any(char.IsDigit)) return "Password must contain letters and numbers";
        return null;
    }

    public static DateTime SlotStartCairo(DateOnly date, string slot) =>
        date.ToDateTime(TimeOnly.ParseExact(slot, "HH:mm"));
}

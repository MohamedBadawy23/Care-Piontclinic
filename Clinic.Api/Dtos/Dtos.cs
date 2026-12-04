using System.ComponentModel.DataAnnotations;

namespace Clinic.Api.Dtos;

public static class Rx
{
    // Egyptian mobile (01xxxxxxxxx) or international (+20...). Digits only after optional +.
    public const string Phone = @"^\+?[0-9]{10,15}$";
    public const string Slot = @"^([01][0-9]|2[0-3]):[0-5][0-9]$";
}

public class RegisterRequest
{
    [Required, EmailAddress, MaxLength(200)] public string Email { get; set; } = "";
    [Required, MinLength(2), MaxLength(120)] public string FullName { get; set; } = "";
    [Required, RegularExpression(Rx.Phone, ErrorMessage = "Enter a valid phone number")] public string Phone { get; set; } = "";
    [Required, MinLength(8), MaxLength(100)] public string Password { get; set; } = "";
    [Range(0, 120)] public int Age { get; set; }
    [MaxLength(10)] public string Gender { get; set; } = "";
    public bool AcceptTerms { get; set; }
}

public class LoginRequest
{
    [Required, EmailAddress] public string Email { get; set; } = "";
    [Required] public string Password { get; set; } = "";
}

public class ChangePasswordRequest
{
    [Required] public string CurrentPassword { get; set; } = "";
    [Required, MinLength(8), MaxLength(100)] public string NewPassword { get; set; } = "";
}

public record AuthResponse(string Token, string Email, string FullName, string Role, DateTime ExpiresAt);

public class BookAppointmentRequest
{
    [Range(1, int.MaxValue)] public int DoctorId { get; set; }
    [Required] public string Date { get; set; } = "";          // yyyy-MM-dd
    [Required, RegularExpression(Rx.Slot)] public string TimeSlot { get; set; } = "";
    [Required, MinLength(2), MaxLength(300)] public string Reason { get; set; } = "";
    // Optional overrides: booking for someone else (family member). Defaults to the signed-in patient.
    [MaxLength(120)] public string? PatientName { get; set; }
    [RegularExpression(Rx.Phone)] public string? Phone { get; set; }
    [Range(0, 120)] public int? Age { get; set; }
    [MaxLength(10)] public string? Gender { get; set; }
}

public class CompleteRequest
{
    [MaxLength(2000)] public string Notes { get; set; } = "";
}

public record DoctorDto(int Id, string Name, string Specialty, string Bio, string AvatarColor,
    int YearsExperience, double Rating, decimal ConsultationFee, List<string> AvailableSlots,
    List<int> WorkingDays, int ClinicId, string ClinicName, bool IsActive);

public record AppointmentDto(int Id, DoctorDto Doctor, string PatientName, string Phone,
    string Date, string TimeSlot, string Reason, string Status, string DoctorNotes, decimal Fee);

public record DashboardStats(
    string Role,
    int TotalAppointmentsToday,
    int UpcomingAppointments,
    int CompletedThisWeek,
    int RegisteredPatients,
    decimal RevenueThisMonth,
    List<int> WeeklyChart,
    List<AppointmentDto> NextAppointments);

public record DepartmentDto(string Name, int DoctorCount);
public record ClinicDto(int Id, string Name, string Area, string Address, string Phone, double Lat, double Lng,
    List<string> Departments, bool IsActive);

public class DoctorUpsertRequest
{
    [Required, MinLength(3), MaxLength(120)] public string Name { get; set; } = "";
    [Required, MaxLength(80)] public string Specialty { get; set; } = "";
    [MaxLength(600)] public string Bio { get; set; } = "";
    [Range(1, int.MaxValue)] public int ClinicId { get; set; }
    [Range(0, 60)] public int YearsExperience { get; set; }
    [Range(0, 100000)] public decimal ConsultationFee { get; set; }
    [Required, MinLength(1)] public List<string> AvailableSlots { get; set; } = new();
    [Required, MinLength(1)] public List<int> WorkingDays { get; set; } = new();
    public bool IsActive { get; set; } = true;
    // Only on create: optional login for the doctor.
    [EmailAddress] public string? LoginEmail { get; set; }
    [MinLength(8)] public string? LoginPassword { get; set; }
}

public class ClinicUpsertRequest
{
    [Required, MinLength(3), MaxLength(120)] public string Name { get; set; } = "";
    [Required, MaxLength(80)] public string Area { get; set; } = "";
    [MaxLength(250)] public string Address { get; set; } = "";
    [RegularExpression(Rx.Phone)] public string Phone { get; set; } = "";
    [Range(-90, 90)] public double Lat { get; set; }
    [Range(-180, 180)] public double Lng { get; set; }
    public bool IsActive { get; set; } = true;
}

public record UserDto(int Id, string Email, string FullName, string Phone, string Role, bool IsActive, DateTime CreatedAt);
public record AuditDto(long Id, DateTime At, string UserEmail, string Action, string Entity, string EntityId, string Details);
public record NotificationDto(long Id, DateTime At, string Channel, string Recipient, string Subject, string Status, string Error);

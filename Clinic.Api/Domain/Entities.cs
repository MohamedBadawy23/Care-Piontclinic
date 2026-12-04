namespace Clinic.Api.Domain;

public static class Roles
{
    public const string Patient = "Patient";
    public const string Doctor = "Doctor";
    public const string Admin = "Admin";
}

public class User
{
    public int Id { get; set; }
    public string Email { get; set; } = "";
    public string FullName { get; set; } = "";
    public string Phone { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public string Role { get; set; } = Roles.Patient;
    public bool IsActive { get; set; } = true;
    public int FailedLogins { get; set; }
    public DateTime? LockoutUntil { get; set; }
    public DateTime? TermsAcceptedAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class ClinicBranch
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Area { get; set; } = "";
    public string Address { get; set; } = "";
    public string Phone { get; set; } = "";
    public double Lat { get; set; }
    public double Lng { get; set; }
    public bool IsActive { get; set; } = true;
}

public class Doctor
{
    public int Id { get; set; }
    public int? UserId { get; set; }
    public User? User { get; set; }
    public int ClinicId { get; set; }
    public ClinicBranch? Clinic { get; set; }
    public string Name { get; set; } = "";
    public string Specialty { get; set; } = "";
    public string Bio { get; set; } = "";
    public string AvatarColor { get; set; } = "#6c5ce7";
    public int YearsExperience { get; set; }
    public double Rating { get; set; }
    public decimal ConsultationFee { get; set; }
    public bool IsActive { get; set; } = true;
    /// <summary>"HH:mm" start times of the bookable slots.</summary>
    public List<string> AvailableSlots { get; set; } = new();
    /// <summary>DayOfWeek numbers (0 = Sunday) on which the doctor works.</summary>
    public List<int> WorkingDays { get; set; } = new() { 6, 0, 1, 2, 3, 4 };
}

public class Patient
{
    public int Id { get; set; }
    public int? UserId { get; set; }
    public User? User { get; set; }
    public string FullName { get; set; } = "";
    public string Phone { get; set; } = "";
    public int Age { get; set; }
    public string Gender { get; set; } = "";
}

public enum AppointmentStatus { Upcoming = 0, Completed = 1, Cancelled = 2 }

public class Appointment
{
    public int Id { get; set; }
    public int DoctorId { get; set; }
    public Doctor? Doctor { get; set; }
    public int PatientId { get; set; }
    public Patient? Patient { get; set; }
    public DateOnly Date { get; set; }
    public string TimeSlot { get; set; } = "";
    public string Reason { get; set; } = "";
    public string DoctorNotes { get; set; } = "";
    public AppointmentStatus Status { get; set; } = AppointmentStatus.Upcoming;
    public decimal Fee { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ReminderSentAt { get; set; }
}

public class AuditLog
{
    public long Id { get; set; }
    public DateTime At { get; set; } = DateTime.UtcNow;
    public int? UserId { get; set; }
    public string UserEmail { get; set; } = "";
    public string Action { get; set; } = "";
    public string Entity { get; set; } = "";
    public string EntityId { get; set; } = "";
    public string Details { get; set; } = "";
}

public class NotificationLog
{
    public long Id { get; set; }
    public DateTime At { get; set; } = DateTime.UtcNow;
    public string Channel { get; set; } = "";   // Email | Sms | WhatsApp
    public string Recipient { get; set; } = "";
    public string Subject { get; set; } = "";
    public string Body { get; set; } = "";
    public string Status { get; set; } = "";    // Sent | Failed | NotConfigured
    public string Error { get; set; } = "";
}

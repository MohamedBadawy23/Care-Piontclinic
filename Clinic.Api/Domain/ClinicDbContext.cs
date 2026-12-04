using Microsoft.EntityFrameworkCore;

namespace Clinic.Api.Domain;

public class ClinicDbContext : DbContext
{
    public ClinicDbContext(DbContextOptions<ClinicDbContext> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<ClinicBranch> Clinics => Set<ClinicBranch>();
    public DbSet<Doctor> Doctors => Set<Doctor>();
    public DbSet<Patient> Patients => Set<Patient>();
    public DbSet<Appointment> Appointments => Set<Appointment>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
    public DbSet<NotificationLog> Notifications => Set<NotificationLog>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<User>(e =>
        {
            e.HasIndex(u => u.Email).IsUnique();
            e.Property(u => u.Email).HasMaxLength(200);
            e.Property(u => u.FullName).HasMaxLength(120);
            e.Property(u => u.Phone).HasMaxLength(20);
            e.Property(u => u.Role).HasMaxLength(20);
        });
        b.Entity<Doctor>(e =>
        {
            e.Property(d => d.Name).HasMaxLength(120);
            e.Property(d => d.Specialty).HasMaxLength(80);
            e.Property(d => d.Bio).HasMaxLength(600);
            e.Property(d => d.ConsultationFee).HasPrecision(10, 2);
            e.HasOne(d => d.User).WithMany().HasForeignKey(d => d.UserId).OnDelete(DeleteBehavior.SetNull);
        });
        b.Entity<Patient>(e =>
        {
            e.HasIndex(p => p.UserId);
            e.Property(p => p.FullName).HasMaxLength(120);
            e.Property(p => p.Phone).HasMaxLength(20);
        });
        b.Entity<Appointment>(e =>
        {
            e.Property(a => a.Fee).HasPrecision(10, 2);
            e.Property(a => a.Reason).HasMaxLength(300);
            e.Property(a => a.DoctorNotes).HasMaxLength(2000);
            e.HasIndex(a => new { a.DoctorId, a.Date });
            // A slot can only be held by one non-cancelled appointment. Enforced by the database,
            // so two simultaneous requests can never double-book (Cancelled = 2).
            e.HasIndex(a => new { a.DoctorId, a.Date, a.TimeSlot })
                .IsUnique().HasFilter("\"Status\" <> 2");
        });
        b.Entity<AuditLog>(e => e.HasIndex(a => a.At));
    }
}

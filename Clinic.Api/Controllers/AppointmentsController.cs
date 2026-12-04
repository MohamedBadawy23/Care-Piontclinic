using Clinic.Api.Domain;
using Clinic.Api.Dtos;
using Clinic.Api.Infrastructure;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Clinic.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/appointments")]
public class AppointmentsController : ControllerBase
{
    private readonly ClinicDbContext _db;
    private readonly AuditService _audit;
    private readonly NotificationService _notify;
    public AppointmentsController(ClinicDbContext db, AuditService audit, NotificationService notify)
    { _db = db; _audit = audit; _notify = notify; }

    private IQueryable<Appointment> Query() =>
        _db.Appointments.Include(a => a.Doctor).ThenInclude(d => d!.Clinic).Include(a => a.Patient).ThenInclude(p => p!.User);

    /// <summary>Restricts a query to what the signed-in user may see: patients their own, doctors their own patients, admins everything.</summary>
    private IQueryable<Appointment> Scoped(IQueryable<Appointment> q)
    {
        var uid = User.UserId();
        if (User.IsInRole(Roles.Admin)) return q;
        if (User.IsInRole(Roles.Doctor)) return q.Where(a => a.Doctor!.UserId == uid);
        return q.Where(a => a.Patient!.UserId == uid);
    }

    [HttpGet]
    public async Task<List<AppointmentDto>> GetAll([FromQuery] string? status, [FromQuery] string? date)
    {
        var q = Scoped(Query());
        if (Enum.TryParse<AppointmentStatus>(status, true, out var s)) q = q.Where(a => a.Status == s);
        if (DateOnly.TryParse(date, out var d)) q = q.Where(a => a.Date == d);
        var list = await q.OrderBy(a => a.Date).ThenBy(a => a.TimeSlot).Take(500).ToListAsync();
        return list.Select(a => a.ToDto()).ToList();
    }

    [HttpPost]
    [Authorize(Roles = Roles.Patient + "," + Roles.Admin)]
    public async Task<ActionResult<AppointmentDto>> Book(BookAppointmentRequest req)
    {
        if (!DateOnly.TryParseExact(req.Date, "yyyy-MM-dd", out var date))
            return BadRequest(new { error = "Invalid date, use yyyy-MM-dd" });
        var today = Helpers.TodayCairo();
        if (date < today || date > today.AddDays(90))
            return BadRequest(new { error = "Choose a date within the next 90 days" });

        var doctor = await _db.Doctors.Include(d => d.Clinic).FirstOrDefaultAsync(d => d.Id == req.DoctorId && d.IsActive);
        if (doctor is null) return NotFound(new { error = "Doctor not found" });
        if (!doctor.WorkingDays.Contains((int)date.DayOfWeek))
            return BadRequest(new { error = "The doctor does not work on this day" });
        if (!doctor.AvailableSlots.Contains(req.TimeSlot))
            return BadRequest(new { error = "Slot not available for this doctor" });
        if (Helpers.SlotStartCairo(date, req.TimeSlot) <= Helpers.NowCairo())
            return BadRequest(new { error = "This time has already passed" });

        var uid = User.UserId();
        var user = await _db.Users.FindAsync(uid);
        var patient = await _db.Patients.FirstOrDefaultAsync(p => p.UserId == uid);
        if (patient is null)
        {
            // Admin booking on behalf of a walk-in: needs the patient details.
            if (string.IsNullOrWhiteSpace(req.PatientName) || string.IsNullOrWhiteSpace(req.Phone))
                return BadRequest(new { error = "Patient name and phone are required" });
            patient = new Patient { FullName = req.PatientName!, Phone = req.Phone!, Age = req.Age ?? 0, Gender = req.Gender ?? "" };
            _db.Patients.Add(patient);
        }
        else if (!string.IsNullOrWhiteSpace(req.PatientName) && req.PatientName.Trim() != patient.FullName)
        {
            // Booking for a family member: separate patient record owned by the same account.
            patient = new Patient { UserId = uid, FullName = req.PatientName.Trim(), Phone = req.Phone ?? patient.Phone, Age = req.Age ?? 0, Gender = req.Gender ?? "" };
            _db.Patients.Add(patient);
        }

        var clash = await _db.Appointments.AnyAsync(a => a.DoctorId == doctor.Id && a.Date == date &&
            a.TimeSlot == req.TimeSlot && a.Status != AppointmentStatus.Cancelled);
        if (clash) return Conflict(new { error = "This slot is already booked" });

        var appt = new Appointment
        {
            Doctor = doctor, Patient = patient, Date = date, TimeSlot = req.TimeSlot,
            Reason = req.Reason.Trim(), Fee = doctor.ConsultationFee, Status = AppointmentStatus.Upcoming,
        };
        _db.Appointments.Add(appt);
        try { await _db.SaveChangesAsync(); }
        catch (DbUpdateException) { return Conflict(new { error = "This slot is already booked" }); }
        _audit.Add(User, "Book", "Appointment", appt.Id.ToString(), $"{doctor.Name} {req.Date} {req.TimeSlot}");
        await _db.SaveChangesAsync();
        await _notify.BookingConfirmed(appt, user?.Email ?? "");
        return Created($"/api/appointments/{appt.Id}", appt.ToDto());
    }

    [HttpPost("{id:int}/cancel")]
    public async Task<IActionResult> Cancel(int id)
    {
        var appt = await Scoped(Query()).FirstOrDefaultAsync(a => a.Id == id);
        if (appt is null) return NotFound();
        if (appt.Status != AppointmentStatus.Upcoming) return BadRequest(new { error = "Only upcoming appointments can be cancelled" });
        // Patients need at least 2 hours' notice; doctors and admins can always cancel.
        if (User.IsInRole(Roles.Patient) && Helpers.SlotStartCairo(appt.Date, appt.TimeSlot) < Helpers.NowCairo().AddHours(2))
            return BadRequest(new { error = "Appointments can be cancelled online up to 2 hours before. Please call the clinic." });
        appt.Status = AppointmentStatus.Cancelled;
        _audit.Add(User, "Cancel", "Appointment", id.ToString());
        await _db.SaveChangesAsync();
        await _notify.BookingCancelled(appt, appt.Patient!.User?.Email ?? "");
        return NoContent();
    }

    [HttpPost("{id:int}/complete")]
    [Authorize(Roles = Roles.Doctor + "," + Roles.Admin)]
    public async Task<IActionResult> Complete(int id, CompleteRequest? req)
    {
        var appt = await Scoped(Query()).FirstOrDefaultAsync(a => a.Id == id);
        if (appt is null) return NotFound();
        if (appt.Status != AppointmentStatus.Upcoming) return BadRequest(new { error = "Only upcoming appointments can be completed" });
        appt.Status = AppointmentStatus.Completed;
        appt.DoctorNotes = req?.Notes?.Trim() ?? "";
        _audit.Add(User, "Complete", "Appointment", id.ToString());
        await _db.SaveChangesAsync();
        return NoContent();
    }
}

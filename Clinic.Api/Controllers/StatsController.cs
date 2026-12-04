using Clinic.Api.Domain;
using Clinic.Api.Dtos;
using Clinic.Api.Infrastructure;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Clinic.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/stats")]
public class StatsController : ControllerBase
{
    private readonly ClinicDbContext _db;
    public StatsController(ClinicDbContext db) => _db = db;

    [HttpGet("dashboard")]
    public async Task<DashboardStats> Dashboard()
    {
        var uid = User.UserId();
        var role = User.IsInRole(Roles.Admin) ? Roles.Admin : User.IsInRole(Roles.Doctor) ? Roles.Doctor : Roles.Patient;
        var q = _db.Appointments.AsQueryable();
        if (role == Roles.Doctor) q = q.Where(a => a.Doctor!.UserId == uid);
        if (role == Roles.Patient) q = q.Where(a => a.Patient!.UserId == uid);

        var today = Helpers.TodayCairo();
        var weekStart = today.AddDays(-6);
        var monthStart = new DateOnly(today.Year, today.Month, 1);
        var cancelled = AppointmentStatus.Cancelled;

        var todayCount = await q.CountAsync(a => a.Date == today && a.Status != cancelled);
        var upcoming = await q.CountAsync(a => a.Date >= today && a.Status == AppointmentStatus.Upcoming);
        var completedWeek = await q.CountAsync(a => a.Date >= weekStart && a.Status == AppointmentStatus.Completed);
        var patients = role == Roles.Admin ? await _db.Patients.CountAsync()
            : await q.Select(a => a.PatientId).Distinct().CountAsync();
        var revenue = role == Roles.Patient ? 0m :
            (await q.Where(a => a.Date >= monthStart && a.Status == AppointmentStatus.Completed).Select(a => a.Fee).ToListAsync()).Sum();

        var weekRows = await q.Where(a => a.Date >= weekStart && a.Date <= today && a.Status != cancelled)
            .GroupBy(a => a.Date).Select(g => new { g.Key, N = g.Count() }).ToListAsync();
        var chart = Enumerable.Range(0, 7).Select(i => weekRows.FirstOrDefault(r => r.Key == weekStart.AddDays(i))?.N ?? 0).ToList();

        var next = await q.Include(a => a.Doctor).ThenInclude(d => d!.Clinic).Include(a => a.Patient)
            .Where(a => a.Date >= today && a.Status == AppointmentStatus.Upcoming)
            .OrderBy(a => a.Date).ThenBy(a => a.TimeSlot).Take(6).ToListAsync();

        return new DashboardStats(role, todayCount, upcoming, completedWeek, patients, revenue, chart,
            next.Select(a => a.ToDto()).ToList());
    }
}

using Clinic.Api.Domain;
using Clinic.Api.Dtos;
using Clinic.Api.Infrastructure;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Clinic.Api.Controllers;

/// <summary>Public, read-only: doctors and clinics people can browse before signing in.</summary>
[ApiController]
[Route("api")]
public class CatalogController : ControllerBase
{
    private readonly ClinicDbContext _db;
    public CatalogController(ClinicDbContext db) => _db = db;

    [HttpGet("doctors")]
    public async Task<List<DoctorDto>> Doctors()
    {
        var list = await _db.Doctors.Include(d => d.Clinic).Where(d => d.IsActive && d.Clinic!.IsActive)
            .OrderBy(d => d.Name).ToListAsync();
        return list.Select(d => d.ToDto()).ToList();
    }

    [HttpGet("doctors/departments")]
    public async Task<List<DepartmentDto>> Departments() =>
        (await _db.Doctors.Where(d => d.IsActive).GroupBy(d => d.Specialty)
            .Select(g => new { Name = g.Key, N = g.Count() }).ToListAsync())
            .OrderBy(x => x.Name).Select(x => new DepartmentDto(x.Name, x.N)).ToList();

    [HttpGet("doctors/{id:int}/booked-slots")]
    public async Task<ActionResult<List<string>>> BookedSlots(int id, [FromQuery] string date)
    {
        if (!DateOnly.TryParse(date, out var d)) return BadRequest(new { error = "Invalid date, use yyyy-MM-dd" });
        return await _db.Appointments
            .Where(a => a.DoctorId == id && a.Date == d && a.Status != AppointmentStatus.Cancelled)
            .Select(a => a.TimeSlot).ToListAsync();
    }

    [HttpGet("clinics")]
    public async Task<List<ClinicDto>> Clinics()
    {
        var clinics = await _db.Clinics.Where(c => c.IsActive).OrderBy(c => c.Name).ToListAsync();
        var docs = await _db.Doctors.Where(d => d.IsActive).Select(d => new { d.ClinicId, d.Specialty }).ToListAsync();
        return clinics.Select(c => new ClinicDto(c.Id, c.Name, c.Area, c.Address, c.Phone, c.Lat, c.Lng,
            docs.Where(d => d.ClinicId == c.Id).Select(d => d.Specialty).Distinct().OrderBy(s => s).ToList(), c.IsActive)).ToList();
    }
}

using Clinic.Api.Domain;
using Clinic.Api.Dtos;
using Clinic.Api.Infrastructure;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

namespace Clinic.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly ClinicDbContext _db;
    private readonly TokenService _tokens;
    private readonly AuditService _audit;
    public AuthController(ClinicDbContext db, TokenService tokens, AuditService audit) { _db = db; _tokens = tokens; _audit = audit; }

    private AuthResponse Issue(User u)
    {
        var (token, exp) = _tokens.Issue(u);
        return new AuthResponse(token, u.Email, u.FullName, u.Role, exp);
    }

    [HttpPost("register")]
    [EnableRateLimiting("auth")]
    public async Task<ActionResult<AuthResponse>> Register(RegisterRequest req)
    {
        if (!req.AcceptTerms) return BadRequest(new { error = "You must accept the Terms and Privacy Policy" });
        var problem = Helpers.PasswordProblem(req.Password);
        if (problem is not null) return BadRequest(new { error = problem });
        var email = req.Email.Trim().ToLowerInvariant();
        if (await _db.Users.AnyAsync(u => u.Email == email)) return Conflict(new { error = "This email is already registered" });

        var user = new User
        {
            Email = email, FullName = req.FullName.Trim(), Phone = req.Phone.Trim(),
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.Password), Role = Roles.Patient,
            TermsAcceptedAt = DateTime.UtcNow,
        };
        _db.Users.Add(user);
        _db.Patients.Add(new Patient { User = user, FullName = user.FullName, Phone = user.Phone, Age = req.Age, Gender = req.Gender });
        await _db.SaveChangesAsync();
        _audit.Add(null, "Register", "User", user.Id.ToString(), user.Email);
        await _db.SaveChangesAsync();
        return Ok(Issue(user));
    }

    [HttpPost("login")]
    [EnableRateLimiting("auth")]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest req)
    {
        var email = req.Email.Trim().ToLowerInvariant();
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == email);
        if (user is not null && user.LockoutUntil > DateTime.UtcNow)
            return StatusCode(429, new { error = "Too many failed attempts. Try again in a few minutes." });

        if (user is null || !user.IsActive || !BCrypt.Net.BCrypt.Verify(req.Password, user.PasswordHash))
        {
            if (user is not null && user.IsActive)
            {
                user.FailedLogins++;
                if (user.FailedLogins >= 5) { user.LockoutUntil = DateTime.UtcNow.AddMinutes(15); user.FailedLogins = 0; }
                _audit.Add(null, "LoginFailed", "User", user.Id.ToString(), user.Email);
                await _db.SaveChangesAsync();
            }
            return Unauthorized(new { error = "Wrong email or password" });
        }
        user.FailedLogins = 0; user.LockoutUntil = null;
        _audit.Add(null, "Login", "User", user.Id.ToString(), user.Email);
        await _db.SaveChangesAsync();
        return Ok(Issue(user));
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<ActionResult<object>> Me()
    {
        var u = await _db.Users.FindAsync(User.UserId());
        if (u is null || !u.IsActive) return Unauthorized();
        return Ok(new { u.Email, u.FullName, u.Phone, u.Role });
    }

    [HttpPost("change-password")]
    [Authorize]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> ChangePassword(ChangePasswordRequest req)
    {
        var u = await _db.Users.FindAsync(User.UserId());
        if (u is null) return Unauthorized();
        if (!BCrypt.Net.BCrypt.Verify(req.CurrentPassword, u.PasswordHash))
            return BadRequest(new { error = "Current password is wrong" });
        var problem = Helpers.PasswordProblem(req.NewPassword);
        if (problem is not null) return BadRequest(new { error = problem });
        u.PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.NewPassword);
        _audit.Add(User, "PasswordChanged", "User", u.Id.ToString());
        await _db.SaveChangesAsync();
        return NoContent();
    }
}

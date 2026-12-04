using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Mail;
using System.Security.Claims;
using System.Text;
using Clinic.Api.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace Clinic.Api.Infrastructure;

public class TokenService
{
    private readonly SymmetricSecurityKey _key;
    public TokenService(IConfiguration cfg) =>
        _key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(cfg["Jwt:Key"]!));

    public static TokenValidationParameters Validation(string key) => new()
    {
        ValidateIssuer = true, ValidIssuer = "carepoint",
        ValidateAudience = true, ValidAudience = "carepoint-app",
        ValidateLifetime = true, ClockSkew = TimeSpan.FromMinutes(1),
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key)),
    };

    public (string token, DateTime expires) Issue(User u)
    {
        var expires = DateTime.UtcNow.AddHours(8);
        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, u.Id.ToString()),
            new Claim(ClaimTypes.Email, u.Email),
            new Claim(ClaimTypes.Name, u.FullName),
            new Claim(ClaimTypes.Role, u.Role),
        };
        var jwt = new JwtSecurityToken("carepoint", "carepoint-app", claims, expires: expires,
            signingCredentials: new SigningCredentials(_key, SecurityAlgorithms.HmacSha256));
        return (new JwtSecurityTokenHandler().WriteToken(jwt), expires);
    }
}

public class AuditService
{
    private readonly ClinicDbContext _db;
    public AuditService(ClinicDbContext db) => _db = db;

    /// <summary>Adds an audit row to the current unit of work; the caller saves.</summary>
    public void Add(ClaimsPrincipal? actor, string action, string entity, string entityId, string details = "")
    {
        int? uid = null; var email = "";
        if (actor?.Identity?.IsAuthenticated == true) { uid = actor.UserId(); email = actor.Email(); }
        _db.AuditLogs.Add(new AuditLog { UserId = uid, UserEmail = email, Action = action, Entity = entity, EntityId = entityId, Details = details });
    }
}

/// <summary>
/// Sends booking messages. Every message is written to the Notifications table.
/// Email goes out over SMTP when SMTP_HOST is set; SMS and WhatsApp go out through Twilio when
/// TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN / TWILIO_SMS_FROM (and TWILIO_WHATSAPP_FROM) are set.
/// Without those settings the message is stored with status NotConfigured and nothing leaves the server.
/// </summary>
public class NotificationService
{
    private readonly ClinicDbContext _db;
    private readonly IConfiguration _cfg;
    private readonly IHttpClientFactory _http;
    private readonly ILogger<NotificationService> _log;

    public NotificationService(ClinicDbContext db, IConfiguration cfg, IHttpClientFactory http, ILogger<NotificationService> log)
    { _db = db; _cfg = cfg; _http = http; _log = log; }

    public async Task BookingConfirmed(Appointment a, string patientEmail) =>
        await Send(a, patientEmail, "Appointment confirmed - CarePoint Clinic",
            $"Hello {a.Patient!.FullName}, your appointment with {a.Doctor!.Name} ({a.Doctor.Specialty}) at {a.Doctor.Clinic?.Name} is confirmed for {a.Date:dddd d MMMM yyyy} at {a.TimeSlot}. Fee: {a.Fee:0} EGP. To cancel, sign in to CarePoint.");

    public async Task BookingCancelled(Appointment a, string patientEmail) =>
        await Send(a, patientEmail, "Appointment cancelled - CarePoint Clinic",
            $"Hello {a.Patient!.FullName}, your appointment with {a.Doctor!.Name} on {a.Date:d MMMM yyyy} at {a.TimeSlot} was cancelled. You can book a new time any time from CarePoint.");

    public async Task Reminder(Appointment a, string patientEmail) =>
        await Send(a, patientEmail, "Appointment reminder - CarePoint Clinic",
            $"Reminder: {a.Patient!.FullName}, you have an appointment with {a.Doctor!.Name} tomorrow ({a.Date:d MMMM}) at {a.TimeSlot}, {a.Doctor.Clinic?.Name}.");

    private async Task Send(Appointment a, string email, string subject, string body)
    {
        var phone = a.Patient!.Phone;
        if (!string.IsNullOrWhiteSpace(email)) await Email(email, subject, body);
        if (!string.IsNullOrWhiteSpace(phone))
        {
            await Twilio("Sms", phone, subject, body);
            await Twilio("WhatsApp", phone, subject, body);
        }
    }

    private async Task Record(string channel, string to, string subject, string body, string status, string error = "")
    {
        _db.Notifications.Add(new NotificationLog { Channel = channel, Recipient = to, Subject = subject, Body = body, Status = status, Error = error });
        await _db.SaveChangesAsync();
    }

    private async Task Email(string to, string subject, string body)
    {
        var host = _cfg["SMTP_HOST"];
        if (string.IsNullOrWhiteSpace(host)) { await Record("Email", to, subject, body, "NotConfigured"); return; }
        try
        {
            using var client = new SmtpClient(host, int.TryParse(_cfg["SMTP_PORT"], out var p) ? p : 587)
            {
                EnableSsl = true, Timeout = 10000,
                Credentials = new NetworkCredential(_cfg["SMTP_USER"], _cfg["SMTP_PASSWORD"]),
            };
            var from = _cfg["SMTP_FROM"] ?? _cfg["SMTP_USER"] ?? "no-reply@carepoint.example";
            await client.SendMailAsync(new MailMessage(from, to, subject, body));
            await Record("Email", to, subject, body, "Sent");
        }
        catch (Exception ex)
        {
            _log.LogWarning(ex, "Email to {To} failed", to);
            await Record("Email", to, subject, body, "Failed", ex.Message);
        }
    }

    private async Task Twilio(string channel, string phone, string subject, string body)
    {
        var sid = _cfg["TWILIO_ACCOUNT_SID"]; var token = _cfg["TWILIO_AUTH_TOKEN"];
        var from = channel == "Sms" ? _cfg["TWILIO_SMS_FROM"] : _cfg["TWILIO_WHATSAPP_FROM"];
        if (string.IsNullOrWhiteSpace(sid) || string.IsNullOrWhiteSpace(token) || string.IsNullOrWhiteSpace(from))
        { await Record(channel, phone, subject, body, "NotConfigured"); return; }
        try
        {
            var e164 = ToE164(phone);
            var client = _http.CreateClient();
            client.Timeout = TimeSpan.FromSeconds(10);
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Basic",
                Convert.ToBase64String(Encoding.ASCII.GetBytes($"{sid}:{token}")));
            var form = new FormUrlEncodedContent(new Dictionary<string, string>
            {
                ["To"] = channel == "Sms" ? e164 : $"whatsapp:{e164}",
                ["From"] = from,
                ["Body"] = body,
            });
            var res = await client.PostAsync($"https://api.twilio.com/2010-04-01/Accounts/{sid}/Messages.json", form);
            if (res.IsSuccessStatusCode) await Record(channel, phone, subject, body, "Sent");
            else await Record(channel, phone, subject, body, "Failed", $"HTTP {(int)res.StatusCode}");
        }
        catch (Exception ex)
        {
            _log.LogWarning(ex, "{Channel} to {To} failed", channel, phone);
            await Record(channel, phone, subject, body, "Failed", ex.Message);
        }
    }

    /// <summary>01012345678 -> +201012345678 (Egypt); numbers already starting with + are kept.</summary>
    public static string ToE164(string phone)
    {
        var p = phone.Trim();
        if (p.StartsWith('+')) return p;
        if (p.StartsWith("00")) return "+" + p[2..];
        if (p.StartsWith('0')) return "+20" + p[1..];
        return "+" + p;
    }
}

/// <summary>Sends a reminder the day before each appointment (checked hourly).</summary>
public class ReminderService : BackgroundService
{
    private readonly IServiceProvider _sp;
    private readonly ILogger<ReminderService> _log;
    public ReminderService(IServiceProvider sp, ILogger<ReminderService> log) { _sp = sp; _log = log; }

    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        await Task.Delay(TimeSpan.FromSeconds(30), ct);
        while (!ct.IsCancellationRequested)
        {
            try { await RunOnce(ct); }
            catch (Exception ex) { _log.LogError(ex, "Reminder run failed"); }
            await Task.Delay(TimeSpan.FromHours(1), ct);
        }
    }

    public async Task RunOnce(CancellationToken ct = default)
    {
        using var scope = _sp.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ClinicDbContext>();
        var notifier = scope.ServiceProvider.GetRequiredService<NotificationService>();
        var tomorrow = Helpers.TodayCairo().AddDays(1);
        var due = await db.Appointments.Include(a => a.Doctor).ThenInclude(d => d!.Clinic).Include(a => a.Patient).ThenInclude(p => p!.User)
            .Where(a => a.Date == tomorrow && a.Status == AppointmentStatus.Upcoming && a.ReminderSentAt == null)
            .Take(200).ToListAsync(ct);
        foreach (var a in due)
        {
            await notifier.Reminder(a, a.Patient!.User?.Email ?? "");
            a.ReminderSentAt = DateTime.UtcNow;
            await db.SaveChangesAsync(ct);
        }
    }
}

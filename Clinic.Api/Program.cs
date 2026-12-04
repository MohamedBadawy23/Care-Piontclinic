using System.Threading.RateLimiting;
using Clinic.Api.Domain;
using Clinic.Api.Infrastructure;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
var isProd = builder.Environment.IsProduction();

// ---- Database: PostgreSQL when DATABASE_URL is set (Render), in-memory otherwise (local dev, tests) ----
var databaseUrl = Environment.GetEnvironmentVariable("DATABASE_URL");
var usePostgres = !string.IsNullOrWhiteSpace(databaseUrl);
if (usePostgres)
{
    var uri = new Uri(databaseUrl!);
    var userInfo = uri.UserInfo.Split(':', 2);
    var sslMode = Environment.GetEnvironmentVariable("DATABASE_SSL") == "false" ? "Disable" : "Require";
    var port = uri.Port > 0 ? uri.Port : 5432;
    var conn = $"Host={uri.Host};Port={port};Database={uri.AbsolutePath.Trim('/')};Username={Uri.UnescapeDataString(userInfo[0])};Password={Uri.UnescapeDataString(userInfo[1])};SSL Mode={sslMode};Trust Server Certificate=true";
    builder.Services.AddDbContext<ClinicDbContext>(o => o.UseNpgsql(conn));
}
else
{
    var dbName = builder.Configuration["InMemoryDbName"] ?? "clinic";
    builder.Services.AddDbContext<ClinicDbContext>(o => o.UseInMemoryDatabase(dbName));
}

// ---- JWT ----
var jwtKey = builder.Configuration["JWT_KEY"] ?? builder.Configuration["Jwt:Key"];
if (string.IsNullOrWhiteSpace(jwtKey) || jwtKey.Length < 32)
{
    if (isProd) throw new InvalidOperationException("JWT_KEY must be set (at least 32 characters) in production.");
    jwtKey = "dev-only-key-change-me-0123456789abcdef0123456789";
}
builder.Configuration["Jwt:Key"] = jwtKey;
builder.Services.AddSingleton<TokenService>();
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(o => { o.TokenValidationParameters = TokenService.Validation(jwtKey); o.MapInboundClaims = true; });
builder.Services.AddAuthorization();

builder.Services.AddScoped<AuditService>();
builder.Services.AddScoped<NotificationService>();
builder.Services.AddHttpClient();
builder.Services.AddSingleton<ReminderService>();
builder.Services.AddHostedService(sp => sp.GetRequiredService<ReminderService>());

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddProblemDetails();
builder.Services.AddHealthChecks().AddCheck("db", () => Microsoft.Extensions.Diagnostics.HealthChecks.HealthCheckResult.Healthy());

// Brute-force protection on login/register: 10 requests per minute per client IP.
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    o.AddPolicy("auth", ctx => RateLimitPartition.GetFixedWindowLimiter(
        ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = builder.Configuration.GetValue("AuthRateLimit", 10), Window = TimeSpan.FromMinutes(1) }));
});

builder.Services.Configure<ForwardedHeadersOptions>(o =>
{
    o.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    o.KnownNetworks.Clear(); o.KnownProxies.Clear();   // Render terminates TLS in front of the container
});

// CORS: the Vercel app proxies /api, so browsers normally never cross origins. FRONTEND_URL is for direct calls.
var frontendUrl = builder.Configuration["FRONTEND_URL"];
builder.Services.AddCors(opt => opt.AddPolicy("frontend", p =>
{
    if (!string.IsNullOrWhiteSpace(frontendUrl))
        p.WithOrigins(frontendUrl.Split(',', StringSplitOptions.TrimEntries)).AllowAnyMethod().AllowAnyHeader();
    else if (!isProd)
        p.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader();
}));

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<ClinicDbContext>();
    if (usePostgres) db.Database.Migrate(); else db.Database.EnsureCreated();
    SeedData.Run(db, app.Configuration, isProd);
}

app.UseForwardedHeaders();
app.UseExceptionHandler();   // unhandled errors become a generic 500 ProblemDetails, no stack traces
app.Use(async (ctx, next) =>
{
    var h = ctx.Response.Headers;
    h["X-Content-Type-Options"] = "nosniff";
    h["X-Frame-Options"] = "DENY";
    h["Referrer-Policy"] = "no-referrer";
    h["Cache-Control"] = "no-store";
    await next();
});
if (isProd) app.UseHsts();
app.UseCors("frontend");
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
if (!isProd || app.Configuration["ENABLE_SWAGGER"] == "true") { app.UseSwagger(); app.UseSwaggerUI(); }
app.MapHealthChecks("/health");
app.MapControllers();
app.Run();

public partial class Program { }

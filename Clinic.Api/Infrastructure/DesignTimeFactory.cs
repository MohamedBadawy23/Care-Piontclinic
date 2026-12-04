using Clinic.Api.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace Clinic.Api.Infrastructure;

/// <summary>Lets `dotnet ef migrations add` build the model against PostgreSQL without a running database.</summary>
public class DesignTimeFactory : IDesignTimeDbContextFactory<ClinicDbContext>
{
    public ClinicDbContext CreateDbContext(string[] args) =>
        new(new DbContextOptionsBuilder<ClinicDbContext>().UseNpgsql("Host=localhost;Database=carepoint").Options);
}

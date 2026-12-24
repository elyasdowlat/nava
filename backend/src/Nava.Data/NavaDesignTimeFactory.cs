using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.Extensions.Configuration;

namespace Nava.Data;

/// <summary>
/// Design-time factory برای dotnet-ef تا بتواند migration بسازد
/// بدون نیاز به راه‌اندازی کامل DI container.
///
/// استفاده:
///   dotnet ef migrations add InitialCreate --project src/Nava.Data --startup-project src/Nava.Api
///   dotnet ef database update --project src/Nava.Data --startup-project src/Nava.Api
/// </summary>
public class NavaDesignTimeFactory : IDesignTimeDbContextFactory<NavaDbContext>
{
    public NavaDbContext CreateDbContext(string[] args)
    {
        // پیکربندی را از appsettings.json پروژهٔ Api بخوان
        var basePath = Directory.GetCurrentDirectory();
        var apiPath = Path.Combine(basePath, "src", "Nava.Api");
        if (!Directory.Exists(apiPath))
        {
            apiPath = basePath;
        }

        var configuration = new ConfigurationBuilder()
            .SetBasePath(apiPath)
            .AddJsonFile("appsettings.json", optional: false)
            .AddJsonFile("appsettings.Development.json", optional: true)
            .AddEnvironmentVariables()
            .Build();

        var connectionString = configuration.GetConnectionString("Default")
            ?? throw new InvalidOperationException("ConnectionStrings:Default در پیکربندی یافت نشد.");

        var optionsBuilder = new DbContextOptionsBuilder<NavaDbContext>()
            .UseSqlServer(connectionString, sql =>
            {
                sql.MigrationsAssembly(typeof(NavaDbContext).Assembly.FullName);
                sql.EnableRetryOnFailure(
                    maxRetryCount: 3,
                    maxRetryDelay: TimeSpan.FromSeconds(5),
                    errorNumbersToAdd: null);
            });

        return new NavaDbContext(optionsBuilder.Options);
    }
}

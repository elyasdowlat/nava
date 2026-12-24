using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Nava.Data;
using Nava.Data.Seed;

namespace Nava.Tests.Helpers;

/// <summary>
/// WebApplicationFactory با SQLite in-memory به‌جای SQL Server.
/// برای تست‌های integration که به API واقعی نیاز دارند.
/// </summary>
public class SqliteWebAppFactory : WebApplicationFactory<Program>
{
    private SqliteConnection? _connection;

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");

        builder.ConfigureServices(services =>
        {
            // حذف تمام ثبت‌های مربوط به DbContext (SqlServer) — باید همه را پاک کنیم
            var toRemove = services.Where(d =>
                d.ServiceType == typeof(DbContextOptions<NavaDbContext>) ||
                d.ServiceType == typeof(DbContextOptions) ||
                d.ServiceType == typeof(NavaDbContext) ||
                d.ServiceType.FullName?.Contains("IDbContextOptionsConfiguration") == true ||
                d.ServiceType.FullName?.Contains("DbContextOptions") == true)
            .ToList();

            foreach (var d in toRemove)
                services.Remove(d);

            // افزودن SQLite in-memory
            _connection = new SqliteConnection("DataSource=:memory:");
            _connection.Open();

            services.AddDbContext<NavaDbContext>(options =>
                options.UseSqlite(_connection));

            // ساخت schema و seed دادهٔ نمونه
            using var scope = services.BuildServiceProvider().CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<NavaDbContext>();
            db.Database.EnsureCreated();
            DataSeeder.SeedAsync(db).GetAwaiter().GetResult();
        });
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing)
        {
            _connection?.Dispose();
        }
        base.Dispose(disposing);
    }
}

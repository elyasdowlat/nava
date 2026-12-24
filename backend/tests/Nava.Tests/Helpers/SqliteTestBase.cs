using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Nava.Data;
using Nava.Data.Seed;

namespace Nava.Tests.Helpers;

/// <summary>
/// پایهٔ تست‌ها با SQLite in-memory — schema واقعی + isolation کامل.
/// </summary>
public abstract class SqliteTestBase : IDisposable
{
    private readonly SqliteConnection _connection;
    protected NavaDbContext Db { get; }
    protected IServiceProvider Services { get; }

    protected SqliteTestBase()
    {
        _connection = new SqliteConnection("DataSource=:memory:");
        _connection.Open();

        var options = new DbContextOptionsBuilder<NavaDbContext>()
            .UseSqlite(_connection)
            .Options;

        Db = new NavaDbContext(options);
        Db.Database.EnsureCreated();
        DataSeeder.SeedAsync(Db).GetAwaiter().GetResult();
    }

    public void Dispose()
    {
        Db.Dispose();
        _connection.Dispose();
    }
}

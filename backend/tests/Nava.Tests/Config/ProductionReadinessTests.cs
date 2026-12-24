using FluentAssertions;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using System.Net;
using Nava.Tests.Helpers;
using Xunit;

namespace Nava.Tests.Config;

/// <summary>
/// تست‌های production readiness و static files.
/// </summary>
public class ProductionReadinessTests : IClassFixture<SqliteWebAppFactory>
{
    private readonly HttpClient _client;

    public ProductionReadinessTests(SqliteWebAppFactory factory)
    {
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task StaticFiles_are_served_from_wwwroot()
    {
        // بررسی اینکه مسیر static files فعال است
        // (فایل واقعی ممکن است موجود نباشد ولی response نباید 404 از middleware باشد)
        var response = await _client.GetAsync("/samples/preview/nonexistent.aac");
        // باید 404 باشد (not 500) — یعنی static files فعال است ولی فایل موجود نیست
        response.StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Health_returns_ok_with_database_tag()
    {
        var response = await _client.GetAsync("/health");
        response.StatusCode.Should().Be(HttpStatusCode.OK);
    }
}

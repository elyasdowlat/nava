using System.Net;
using System.Net.Http.Json;
using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Nava.Data;
using Nava.Tests.Helpers;
using Xunit;

namespace Nava.Tests.Config;

/// <summary>
/// تست‌های integration برای ConfigController و /config/app-info.
/// از SqliteWebAppFactory برای اجرای API با SQLite in-memory استفاده می‌کند.
/// بخش ۹.۹ سند MVP-SPEC.
/// </summary>
public class ConfigControllerTests : IClassFixture<SqliteWebAppFactory>
{
    private readonly HttpClient _client;

    public ConfigControllerTests(SqliteWebAppFactory factory)
    {
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task GetAppInfo_returns_ok_with_name_and_localizedName()
    {
        var response = await _client.GetAsync("/config/app-info");

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var body = await response.Content.ReadFromJsonAsync<AppInfoResponse>();
        body.Should().NotBeNull();
        body!.Name.Should().NotBeNullOrEmpty();
        body.LocalizedName.Should().NotBeNullOrEmpty();
        body.ApiVersion.Should().NotBeNullOrEmpty();
    }

    [Fact]
    public async Task GetAppInfo_returns_etag_header()
    {
        var response = await _client.GetAsync("/config/app-info");
        response.Headers.ETag.Should().NotBeNull();
    }

    [Fact]
    public async Task GetAppInfo_with_matching_etag_returns_304()
    {
        var first = await _client.GetAsync("/config/app-info");
        var etag = first.Headers.ETag!.Tag;

        var request = new HttpRequestMessage(HttpMethod.Get, "/config/app-info");
        request.Headers.IfNoneMatch.ParseAdd(etag);
        var second = await _client.SendAsync(request);

        second.StatusCode.Should().Be(HttpStatusCode.NotModified);
    }

    [Fact]
    public async Task GetHealth_returns_ok()
    {
        var response = await _client.GetAsync("/health");
        response.StatusCode.Should().Be(HttpStatusCode.OK);
    }

    private sealed record AppInfoResponse(
        string Name,
        string LocalizedName,
        string Tagline,
        string ApiVersion,
        string Environment);
}

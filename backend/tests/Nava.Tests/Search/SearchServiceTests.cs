using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Nava.Core.Entities;
using Nava.Services.Search;
using Nava.Tests.Helpers;
using Xunit;

namespace Nava.Tests.Search;

/// <summary>
/// تست‌های SearchService. بخش F-03 سند MVP-SPEC.
/// </summary>
public class SearchServiceTests : SqliteTestBase
{
    private readonly SearchService _svc;

    public SearchServiceTests()
    {
        _svc = new SearchService(Db);
    }

    [Fact]
    public async Task SearchAsync_with_empty_query_returns_empty()
    {
        var result = await _svc.SearchAsync("");
        result.TotalCount.Should().Be(0);
        result.Tracks.Should().BeEmpty();
    }

    [Fact]
    public async Task SearchAsync_finds_tracks_by_title()
    {
        var firstTrack = await Db.Tracks.FirstAsync();
        var query = firstTrack.Title.Substring(0, Math.Min(3, firstTrack.Title.Length));

        var result = await _svc.SearchAsync(query);

        result.Tracks.Should().NotBeEmpty();
        result.Tracks.Should().Contain(t => t.Id == firstTrack.Id);
    }

    [Fact]
    public async Task SearchAsync_finds_artists_by_name()
    {
        var firstArtist = await Db.Artists.FirstAsync();
        var query = firstArtist.Name.Substring(0, Math.Min(3, firstArtist.Name.Length));

        var result = await _svc.SearchAsync(query);

        result.Artists.Should().NotBeEmpty();
    }

    [Fact]
    public async Task SuggestAsync_returns_results_for_min_2_chars()
    {
        var firstTrack = await Db.Tracks.FirstAsync();
        var query = firstTrack.Title.Substring(0, 2);

        var suggestions = await _svc.SuggestAsync(query);

        suggestions.Should().NotBeEmpty();
    }

    [Fact]
    public async Task SuggestAsync_returns_empty_for_short_query()
    {
        var suggestions = await _svc.SuggestAsync("a");
        suggestions.Should().BeEmpty();
    }

    [Fact]
    public async Task GetTrendingAsync_returns_top_tracks_by_playcount()
    {
        var trending = await _svc.GetTrendingAsync(limit: 5);

        trending.Should().NotBeEmpty();
        trending.Should().HaveCountLessThanOrEqualTo(5);
        // باید نزولی بر اساس playCount باشد
        for (var i = 1; i < trending.Count; i++)
        {
            trending[i].PlayCount.Should().BeLessThanOrEqualTo(trending[i - 1].PlayCount);
        }
    }

    [Fact]
    public async Task SaveSearchHistory_and_get_works()
    {
        var userId = Guid.NewGuid();
        Db.Users.Add(new User { Id = userId, Username = "searchuser", Locale = "fa" });
        await Db.SaveChangesAsync();

        await _svc.SaveSearchHistoryAsync(userId, "test query 1");
        await _svc.SaveSearchHistoryAsync(userId, "test query 2");

        var history = await _svc.GetSearchHistoryAsync(userId);
        history.Should().HaveCount(2);
        history[0].Query.Should().Be("test query 2"); // جدیدترین اول
    }

    [Fact]
    public async Task SaveSearchHistory_dedupes_consecutive_duplicates()
    {
        var userId = Guid.NewGuid();
        Db.Users.Add(new User { Id = userId, Username = "dedupuser", Locale = "fa" });
        await Db.SaveChangesAsync();

        await _svc.SaveSearchHistoryAsync(userId, "same query");
        await _svc.SaveSearchHistoryAsync(userId, "same query");

        var history = await _svc.GetSearchHistoryAsync(userId);
        history.Should().HaveCount(1); // تکراری پاک شد
    }

    [Fact]
    public async Task ClearSearchHistory_removes_all()
    {
        var userId = Guid.NewGuid();
        Db.Users.Add(new User { Id = userId, Username = "clearuser", Locale = "fa" });
        await Db.SaveChangesAsync();

        await _svc.SaveSearchHistoryAsync(userId, "q1");
        await _svc.SaveSearchHistoryAsync(userId, "q2");
        await _svc.ClearSearchHistoryAsync(userId);

        var history = await _svc.GetSearchHistoryAsync(userId);
        history.Should().BeEmpty();
    }
}

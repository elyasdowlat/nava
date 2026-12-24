using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Nava.Services.Catalog;
using Nava.Tests.Helpers;
using Xunit;

namespace Nava.Tests.Catalog;

/// <summary>
/// تست‌های Lyrics endpoint. متن ترانه (plain + synced LRC).
/// </summary>
public class LyricsTests : SqliteTestBase
{
    [Fact]
    public async Task GetLyricsAsync_returns_lyrics_for_track_with_lyrics()
    {
        var svc = new CatalogService(Db);
        // پیدا کردن ترکی که lyrics دارد
        var trackWithLyrics = await Db.Tracks.FirstAsync(t => t.Lyrics != null);

        var lyrics = await svc.GetLyricsAsync(trackWithLyrics.Id);

        lyrics.Should().NotBeNull();
        lyrics!.TrackId.Should().Be(trackWithLyrics.Id);
        lyrics.PlainLyrics.Should().NotBeNullOrEmpty();
        lyrics.SyncedLyrics.Should().NotBeNullOrEmpty();
        lyrics.IsSynced.Should().BeTrue();
    }

    [Fact]
    public async Task GetLyricsAsync_returns_null_for_track_without_lyrics()
    {
        var svc = new CatalogService(Db);
        // پیدا کردن ترکی که lyrics ندارد (اگر وجود دارد)
        var trackWithoutLyrics = await Db.Tracks.FirstOrDefaultAsync(t => t.Lyrics == null && t.SyncedLyrics == null);

        if (trackWithoutLyrics is not null)
        {
            var lyrics = await svc.GetLyricsAsync(trackWithoutLyrics.Id);
            lyrics.Should().BeNull();
        }
    }

    [Fact]
    public async Task GetLyricsAsync_returns_null_for_unknown_track()
    {
        var svc = new CatalogService(Db);
        var lyrics = await svc.GetLyricsAsync(Guid.NewGuid());
        lyrics.Should().BeNull();
    }

    [Fact]
    public async Task GetLyricsAsync_synced_format_starts_with_timestamp()
    {
        var svc = new CatalogService(Db);
        var trackWithSynced = await Db.Tracks.FirstAsync(t => t.SyncedLyrics != null);

        var lyrics = await svc.GetLyricsAsync(trackWithSynced.Id);

        lyrics.Should().NotBeNull();
        lyrics!.SyncedLyrics!.Should().StartWith("[00:");  // LRC format
        lyrics.SyncedLyrics.Should().Contain("]");
    }
}

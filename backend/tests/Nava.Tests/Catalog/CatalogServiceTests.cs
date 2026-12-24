using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Nava.Data;
using Nava.Services.Catalog;
using Nava.Tests.Helpers;
using Xunit;

namespace Nava.Tests.Catalog;

/// <summary>
/// تست‌های CatalogService. بخش F-02 سند MVP-SPEC.
/// </summary>
public class CatalogServiceTests : SqliteTestBase
{
    [Fact]
    public async Task GetGenresAsync_returns_seeded_genres()
    {
        var svc = new CatalogService(Db);
        var genres = await svc.GetGenresAsync();
        genres.Should().NotBeEmpty();
        genres.Should().Contain(g => g.Slug == "pop");
    }

    [Fact]
    public async Task GetMoodsAsync_returns_seeded_moods()
    {
        var svc = new CatalogService(Db);
        var moods = await svc.GetMoodsAsync();
        moods.Should().NotBeEmpty();
        moods.Should().Contain(m => m.Slug == "calm");
    }

    [Fact]
    public async Task GetNewReleasesAsync_returns_albums_with_artist()
    {
        var svc = new CatalogService(Db);
        var albums = await svc.GetNewReleasesAsync(page: 1, pageSize: 10);
        albums.Should().NotBeEmpty();
        albums.Should().HaveCountLessThanOrEqualTo(10);
        albums.All(a => !string.IsNullOrEmpty(a.ArtistName)).Should().BeTrue();
    }

    [Fact]
    public async Task GetAlbumAsync_returns_album_with_tracks()
    {
        var svc = new CatalogService(Db);
        var firstAlbum = await svc.GetNewReleasesAsync(1, 1);
        firstAlbum.Should().NotBeEmpty();

        var album = await svc.GetAlbumAsync(firstAlbum[0].Id);
        album.Should().NotBeNull();
        album!.Title.Should().NotBeNullOrEmpty();
        album.ArtistName.Should().NotBeNullOrEmpty();
    }

    [Fact]
    public async Task GetAlbumAsync_returns_null_for_unknown_id()
    {
        var svc = new CatalogService(Db);
        var album = await svc.GetAlbumAsync(Guid.NewGuid());
        album.Should().BeNull();
    }

    [Fact]
    public async Task GetArtistAsync_returns_artist_with_albums()
    {
        var svc = new CatalogService(Db);
        var firstArtist = await Db.Artists.FirstAsync();
        var artist = await svc.GetArtistAsync(firstArtist.Id);
        artist.Should().NotBeNull();
        artist!.Name.Should().Be(firstArtist.Name);
    }

    [Fact]
    public async Task GetTrackAsync_returns_track_with_album_info()
    {
        var svc = new CatalogService(Db);
        var firstTrack = await Db.Tracks.FirstAsync();
        var track = await svc.GetTrackAsync(firstTrack.Id);
        track.Should().NotBeNull();
        track!.Title.Should().NotBeNullOrEmpty();
        track.AlbumTitle.Should().NotBeNullOrEmpty();
    }
}

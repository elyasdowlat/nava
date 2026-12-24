using Microsoft.AspNetCore.Mvc;
using Nava.Services.Catalog;

namespace Nava.Api.Controllers;

/// <summary>
/// مرور کاتالوگ موسیقی (ژانر، مود، آلبوم، هنرمند، ترک).
/// بخش F-02 سند MVP-SPEC.
/// </summary>
[ApiController]
[Route("catalog")]
public class CatalogController : ControllerBase
{
    private readonly ICatalogService _catalog;

    public CatalogController(ICatalogService catalog)
    {
        _catalog = catalog;
    }

    [HttpGet("genres")]
    public async Task<IActionResult> GetGenres(CancellationToken ct)
        => Ok(await _catalog.GetGenresAsync(ct));

    [HttpGet("moods")]
    public async Task<IActionResult> GetMoods(CancellationToken ct)
        => Ok(await _catalog.GetMoodsAsync(ct));

    [HttpGet("albums")]
    public async Task<IActionResult> GetNewReleases([FromQuery] int page = 1, [FromQuery] int pageSize = 20, CancellationToken ct = default)
        => Ok(await _catalog.GetNewReleasesAsync(page, pageSize, ct));

    [HttpGet("albums/{id:guid}")]
    public async Task<IActionResult> GetAlbum(Guid id, CancellationToken ct)
    {
        var album = await _catalog.GetAlbumAsync(id, ct);
        return album is null ? NotFound() : Ok(album);
    }

    [HttpGet("artists/{id:guid}")]
    public async Task<IActionResult> GetArtist(Guid id, CancellationToken ct)
    {
        var artist = await _catalog.GetArtistAsync(id, ct);
        return artist is null ? NotFound() : Ok(artist);
    }

    [HttpGet("artists/{id:guid}/top-tracks")]
    public async Task<IActionResult> GetArtistTopTracks(Guid id, [FromQuery] int limit = 10, CancellationToken ct = default)
        => Ok(await _catalog.GetArtistTopTracksAsync(id, limit, ct));

    [HttpGet("tracks/{id:guid}")]
    public async Task<IActionResult> GetTrack(Guid id, CancellationToken ct)
    {
        var track = await _catalog.GetTrackAsync(id, ct);
        return track is null ? NotFound() : Ok(track);
    }

    /// <summary>متن ترانهٔ یک آهنگ (plain text و synced LRC).</summary>
    [HttpGet("tracks/{id:guid}/lyrics")]
    public async Task<IActionResult> GetLyrics(Guid id, CancellationToken ct)
    {
        var lyrics = await _catalog.GetLyricsAsync(id, ct);
        return lyrics is null ? NotFound() : Ok(lyrics);
    }

    // --- Phase 5 ---

    [HttpGet("tracks/top")]
    public async Task<IActionResult> GetTopTracks([FromQuery] int limit = 20, CancellationToken ct = default)
        => Ok(await _catalog.GetTopTracksAsync(limit, ct));

    [HttpGet("albums/by-genre/{slug}")]
    public async Task<IActionResult> GetAlbumsByGenre(string slug, [FromQuery] int limit = 20, CancellationToken ct = default)
        => Ok(await _catalog.GetAlbumsByGenreAsync(slug, limit, ct));

    [HttpGet("tracks/by-mood/{slug}")]
    public async Task<IActionResult> GetTracksByMood(string slug, [FromQuery] int limit = 20, CancellationToken ct = default)
        => Ok(await _catalog.GetTracksByMoodAsync(slug, limit, ct));

    [HttpGet("discover")]
    public async Task<IActionResult> GetDiscover([FromQuery] int limit = 10, CancellationToken ct = default)
        => Ok(await _catalog.GetDiscoverAsync(limit, ct));
}

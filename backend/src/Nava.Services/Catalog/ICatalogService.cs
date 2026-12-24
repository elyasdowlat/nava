using Microsoft.EntityFrameworkCore;
using Nava.Core.Entities;
using Nava.Data;

namespace Nava.Services.Catalog;

public interface ICatalogService
{
    Task<List<GenreDto>> GetGenresAsync(CancellationToken ct = default);
    Task<List<MoodDto>> GetMoodsAsync(CancellationToken ct = default);
    Task<List<AlbumDto>> GetNewReleasesAsync(int page = 1, int pageSize = 20, CancellationToken ct = default);
    Task<AlbumDetailDto?> GetAlbumAsync(Guid id, CancellationToken ct = default);
    Task<ArtistDetailDto?> GetArtistAsync(Guid id, CancellationToken ct = default);
    Task<List<TrackDto>> GetArtistTopTracksAsync(Guid artistId, int limit = 10, CancellationToken ct = default);
    Task<TrackDto?> GetTrackAsync(Guid id, CancellationToken ct = default);
    Task<LyricsDto?> GetLyricsAsync(Guid trackId, CancellationToken ct = default);

    // --- Phase 5: Discovery ---
    Task<List<TrackDto>> GetTopTracksAsync(int limit = 20, CancellationToken ct = default);
    Task<List<AlbumDto>> GetAlbumsByGenreAsync(string genreSlug, int limit = 20, CancellationToken ct = default);
    Task<List<TrackDto>> GetTracksByMoodAsync(string moodSlug, int limit = 20, CancellationToken ct = default);
    Task<DiscoverDto> GetDiscoverAsync(int limit = 10, CancellationToken ct = default);
}

public class CatalogService : ICatalogService
{
    private readonly NavaDbContext _db;

    public CatalogService(NavaDbContext db)
    {
        _db = db;
    }

    public async Task<List<GenreDto>> GetGenresAsync(CancellationToken ct = default)
        => await _db.Genres.OrderBy(g => g.Name).Select(g => new GenreDto(g.Id, g.Name, g.Slug)).ToListAsync(ct);

    public async Task<List<MoodDto>> GetMoodsAsync(CancellationToken ct = default)
        => await _db.Moods.OrderBy(m => m.Name).Select(m => new MoodDto(m.Id, m.Name, m.Slug)).ToListAsync(ct);

    public async Task<List<AlbumDto>> GetNewReleasesAsync(int page = 1, int pageSize = 20, CancellationToken ct = default)
    {
        var query = _db.Albums
            .Include(a => a.Artist)
            .Include(a => a.Tracks)
            .OrderByDescending(a => a.ReleaseDate);

        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(ct);

        return items.Select(AlbumDto.From).ToList();
    }

    public async Task<AlbumDetailDto?> GetAlbumAsync(Guid id, CancellationToken ct = default)
    {
        var album = await _db.Albums
            .Include(a => a.Artist)
            .Include(a => a.Tracks).ThenInclude(t => t.Artist)
            .FirstOrDefaultAsync(a => a.Id == id, ct);

        return album is null ? null : AlbumDetailDto.From(album);
    }

    public async Task<ArtistDetailDto?> GetArtistAsync(Guid id, CancellationToken ct = default)
    {
        var artist = await _db.Artists
            .Include(a => a.Albums).ThenInclude(al => al.Tracks)
            .Include(a => a.TopTracks).ThenInclude(t => t.Album)
            .FirstOrDefaultAsync(a => a.Id == id, ct);

        return artist is null ? null : ArtistDetailDto.From(artist);
    }

    public async Task<List<TrackDto>> GetArtistTopTracksAsync(Guid artistId, int limit = 10, CancellationToken ct = default)
    {
        var tracks = await _db.Tracks
            .Include(t => t.Album).ThenInclude(a => a.Artist)
            .Include(t => t.Artist)
            .Where(t => t.ArtistId == artistId || t.Album.ArtistId == artistId)
            .OrderByDescending(t => t.PlayCount)
            .Take(limit)
            .ToListAsync(ct);

        return tracks.Select(TrackDto.From).ToList();
    }

    public async Task<TrackDto?> GetTrackAsync(Guid id, CancellationToken ct = default)
    {
        var track = await _db.Tracks
            .Include(t => t.Album).ThenInclude(a => a.Artist)
            .Include(t => t.Artist)
            .FirstOrDefaultAsync(t => t.Id == id, ct);

        return track is null ? null : TrackDto.From(track);
    }

    public async Task<LyricsDto?> GetLyricsAsync(Guid trackId, CancellationToken ct = default)
    {
        var track = await _db.Tracks
            .FirstOrDefaultAsync(t => t.Id == trackId, ct);

        return track is null ? null : LyricsDto.From(track);
    }

    // --- Phase 5 ---

    public async Task<List<TrackDto>> GetTopTracksAsync(int limit = 20, CancellationToken ct = default)
    {
        var tracks = await _db.Tracks
            .Include(t => t.Album).ThenInclude(a => a.Artist)
            .Include(t => t.Artist)
            .OrderByDescending(t => t.PlayCount)
            .Take(limit)
            .ToListAsync(ct);
        return tracks.Select(TrackDto.From).ToList();
    }

    public async Task<List<AlbumDto>> GetAlbumsByGenreAsync(string genreSlug, int limit = 20, CancellationToken ct = default)
    {
        var albums = await _db.Albums
            .Include(a => a.Artist)
            .Include(a => a.Tracks).ThenInclude(t => t.Genres)
            .Where(a => a.Tracks.Any(t => t.Genres.Any(g => g.Slug == genreSlug)))
            .OrderByDescending(a => a.ReleaseDate)
            .Take(limit)
            .ToListAsync(ct);
        return albums.Select(AlbumDto.From).ToList();
    }

    public async Task<List<TrackDto>> GetTracksByMoodAsync(string moodSlug, int limit = 20, CancellationToken ct = default)
    {
        var tracks = await _db.Tracks
            .Include(t => t.Album).ThenInclude(a => a.Artist)
            .Include(t => t.Artist)
            .Include(t => t.Moods)
            .Where(t => t.Moods.Any(m => m.Slug == moodSlug))
            .OrderByDescending(t => t.PlayCount)
            .Take(limit)
            .ToListAsync(ct);
        return tracks.Select(TrackDto.From).ToList();
    }

    public async Task<DiscoverDto> GetDiscoverAsync(int limit = 10, CancellationToken ct = default)
    {
        var newReleases = await GetNewReleasesAsync(1, limit, ct);
        var topTracks = await GetTopTracksAsync(limit, ct);
        var genres = await GetGenresAsync(ct);
        var moods = await GetMoodsAsync(ct);
        var trendingAlbums = await _db.Albums
            .Include(a => a.Artist)
            .Include(a => a.Tracks)
            .OrderByDescending(a => a.Tracks.Sum(t => t.PlayCount))
            .Take(limit)
            .Select(a => AlbumDto.From(a))
            .ToListAsync(ct);

        return new DiscoverDto(newReleases, topTracks, genres, moods, trendingAlbums);
    }
}

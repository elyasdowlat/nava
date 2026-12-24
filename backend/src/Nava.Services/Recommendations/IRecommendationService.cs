using Microsoft.EntityFrameworkCore;
using Nava.Core.Entities;
using Nava.Data;
using Nava.Services.Catalog;

namespace Nava.Services.Recommendations;

/// <summary>
/// توصیه‌گر شخصی‌سازی‌شده — content-based.
/// بر اساس ژانرهای پسندیده‌شده و پخش‌شده‌های اخیر، ترک‌های مشابه پیشنهاد می‌دهد.
/// بخش V2 سند MVP-SPEC.
/// </summary>
public interface IRecommendationService
{
    Task<RecommendationDto> GetRecommendationsAsync(Guid userId, int limit = 10, CancellationToken ct = default);
}

public class RecommendationService : IRecommendationService
{
    private readonly NavaDbContext _db;

    public RecommendationService(NavaDbContext db)
    {
        _db = db;
    }

    public async Task<RecommendationDto> GetRecommendationsAsync(Guid userId, int limit = 10, CancellationToken ct = default)
    {
        // ۱. ژانرهای پسندیده‌شده کاربر
        var likedGenreIds = await _db.Likes
            .Include(l => l.Track).ThenInclude(t => t.Genres)
            .Where(l => l.UserId == userId)
            .SelectMany(l => l.Track.Genres.Select(g => g.Id))
            .Distinct()
            .ToListAsync(ct);

        // ۲. ژانرهای اخیراً پخش‌شده
        var playedGenreIds = await _db.Plays
            .Include(p => p.Track).ThenInclude(t => t.Genres)
            .Where(p => p.UserId == userId)
            .OrderByDescending(p => p.PlayedAt)
            .Take(20)
            .SelectMany(p => p.Track.Genres.Select(g => g.Id))
            .Distinct()
            .ToListAsync(ct);

        var allGenreIds = likedGenreIds.Union(playedGenreIds).ToList();

        if (allGenreIds.Count == 0)
        {
            // کاربر جدید — ترندها را پیشنهاد بده
            var trendingTracks = await _db.Tracks
                .Include(t => t.Album).ThenInclude(a => a.Artist)
                .Include(t => t.Artist)
                .OrderByDescending(t => t.PlayCount)
                .Take(limit)
                .Select(t => TrackDto.From(t))
                .ToListAsync(ct);

            var trendingAlbums = await _db.Albums
                .Include(a => a.Artist)
                .Include(a => a.Tracks)
                .OrderByDescending(a => a.Tracks.Sum(t => t.PlayCount))
                .Take(limit)
                .Select(a => AlbumDto.From(a))
                .ToListAsync(ct);

            return new RecommendationDto(trendingTracks, trendingAlbums, "ترندها (کاربر جدید)");
        }

        // ۳. آهنگ‌هایی که user ندیده/پسند نکرده، ولی در همان ژانرها هستند
        var likedTrackIds = await _db.Likes
            .Where(l => l.UserId == userId)
            .Select(l => l.TrackId)
            .ToListAsync(ct);

        var playedTrackIds = await _db.Plays
            .Where(p => p.UserId == userId)
            .Select(p => p.TrackId)
            .ToListAsync(ct);

        var knownTrackIds = likedTrackIds.Union(playedTrackIds).ToHashSet();

        var recommendedTracks = await _db.Tracks
            .Include(t => t.Album).ThenInclude(a => a.Artist)
            .Include(t => t.Artist)
            .Include(t => t.Genres)
            .Where(t => t.Genres.Any(g => allGenreIds.Contains(g.Id)) && !knownTrackIds.Contains(t.Id))
            .OrderByDescending(t => t.PlayCount)
            .Take(limit)
            .ToListAsync(ct);

        var recommendedAlbums = await _db.Albums
            .Include(a => a.Artist)
            .Include(a => a.Tracks).ThenInclude(t => t.Genres)
            .Where(a => a.Tracks.Any(t => t.Genres.Any(g => allGenreIds.Contains(g.Id))))
            .OrderByDescending(a => a.ReleaseDate)
            .Take(limit)
            .ToListAsync(ct);

        // نام ژانرهای پایه
        var genreNames = await _db.Genres
            .Where(g => allGenreIds.Contains(g.Id))
            .Select(g => g.Name)
            .ToListAsync(ct);

        var basedOn = genreNames.Count > 0
            ? $"بر اساس سلیقهٔ شما: {string.Join("، ", genreNames.Take(3))}"
            : "بر اساس پخش‌های اخیر";

        return new RecommendationDto(
            recommendedTracks.Select(TrackDto.From).ToList(),
            recommendedAlbums.Select(AlbumDto.From).ToList(),
            basedOn
        );
    }
}

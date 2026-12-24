using Microsoft.EntityFrameworkCore;
using Nava.Core.Entities;
using Nava.Data;
using Nava.Services.Catalog;

namespace Nava.Services.Search;

/// <summary>
/// جستجوی real-time با autocomplete، تاریخچه و trending.
/// بخش F-03 سند MVP-SPEC.
/// </summary>
public interface ISearchService
{
    Task<SearchResults> SearchAsync(string query, int page = 1, int pageSize = 20, CancellationToken ct = default);
    Task<List<SearchSuggestion>> SuggestAsync(string query, int limit = 8, CancellationToken ct = default);
    Task SaveSearchHistoryAsync(Guid userId, string query, CancellationToken ct = default);
    Task<List<SearchHistoryDto>> GetSearchHistoryAsync(Guid userId, int limit = 10, CancellationToken ct = default);
    Task ClearSearchHistoryAsync(Guid userId, CancellationToken ct = default);
    Task<List<Catalog.TrackDto>> GetTrendingAsync(int limit = 20, CancellationToken ct = default);
}

public class SearchService : ISearchService
{
    private readonly NavaDbContext _db;

    public SearchService(NavaDbContext db)
    {
        _db = db;
    }

    public async Task<SearchResults> SearchAsync(string query, int page = 1, int pageSize = 20, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(query))
            return SearchResults.Empty;

        var q = query.Trim().ToLower();
        var skip = (page - 1) * pageSize;

        // Tracks
        var tracks = await _db.Tracks
            .Include(t => t.Album).ThenInclude(a => a.Artist)
            .Include(t => t.Artist)
            .Where(t => t.Title.ToLower().Contains(q) ||
                        (t.LocalizedTitle != null && t.LocalizedTitle.ToLower().Contains(q)) ||
                        (t.Artist != null && t.Artist.Name.ToLower().Contains(q)) ||
                        (t.Album != null && t.Album.Artist != null && t.Album.Artist.Name.ToLower().Contains(q)))
            .OrderByDescending(t => t.PlayCount)
            .Skip(skip)
            .Take(pageSize)
            .Select(t => Catalog.TrackDto.From(t))
            .ToListAsync(ct);

        // Albums
        var albums = await _db.Albums
            .Include(a => a.Artist)
            .Include(a => a.Tracks)
            .Where(a => a.Title.ToLower().Contains(q) ||
                        (a.LocalizedTitle != null && a.LocalizedTitle.ToLower().Contains(q)) ||
                        a.Artist.Name.ToLower().Contains(q))
            .OrderByDescending(a => a.ReleaseDate)
            .Skip(skip)
            .Take(pageSize)
            .Select(a => Catalog.AlbumDto.From(a))
            .ToListAsync(ct);

        // Artists
        var artists = await _db.Artists
            .Where(a => a.Name.ToLower().Contains(q) ||
                        (a.LocalizedName != null && a.LocalizedName.ToLower().Contains(q)))
            .OrderByDescending(a => a.MonthlyListeners)
            .Skip(skip)
            .Take(pageSize)
            .Select(a => Catalog.ArtistDto.From(a))
            .ToListAsync(ct);

        var total = tracks.Count + albums.Count + artists.Count;
        return new SearchResults(tracks, albums, artists, total);
    }

    public async Task<List<SearchSuggestion>> SuggestAsync(string query, int limit = 8, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(query) || query.Length < 2)
            return [];

        var q = query.Trim().ToLower();

        // Autocomplete: اول artists، سپس albums، سپس tracks
        var suggestions = new List<SearchSuggestion>();

        var artists = await _db.Artists
            .Where(a => a.Name.ToLower().Contains(q) ||
                        (a.LocalizedName != null && a.LocalizedName.ToLower().Contains(q)))
            .OrderByDescending(a => a.MonthlyListeners)
            .Take(3)
            .ToListAsync(ct);

        suggestions.AddRange(artists.Select(SearchSuggestion.Artist));

        if (suggestions.Count < limit)
        {
            var albums = await _db.Albums
                .Include(a => a.Artist)
                .Where(a => a.Title.ToLower().Contains(q))
                .OrderByDescending(a => a.ReleaseDate)
                .Take(limit - suggestions.Count)
                .ToListAsync(ct);
            suggestions.AddRange(albums.Select(SearchSuggestion.Album));
        }

        if (suggestions.Count < limit)
        {
            var tracks = await _db.Tracks
                .Include(t => t.Album).ThenInclude(a => a.Artist)
                .Include(t => t.Artist)
                .Where(t => t.Title.ToLower().Contains(q))
                .OrderByDescending(t => t.PlayCount)
                .Take(limit - suggestions.Count)
                .ToListAsync(ct);
            suggestions.AddRange(tracks.Select(SearchSuggestion.Track));
        }

        return suggestions;
    }

    public async Task SaveSearchHistoryAsync(Guid userId, string query, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(query)) return;
        var trimmed = query.Trim();
        if (trimmed.Length > 256) return;

        // جلوگیری از duplicate در آخرین جستجو
        var lastSearch = await _db.SearchHistory
            .Where(h => h.UserId == userId)
            .OrderByDescending(h => h.SearchedAt)
            .FirstOrDefaultAsync(ct);

        if (lastSearch is not null && lastSearch.Query == trimmed)
            return; // تکراری — skip

        _db.SearchHistory.Add(new SearchHistory
        {
            UserId = userId,
            Query = trimmed,
            SearchedAt = DateTime.UtcNow
        });

        // نگه‌داشتن فقط ۲۰ آخرین جستجو
        var allHistory = await _db.SearchHistory
            .Where(h => h.UserId == userId)
            .OrderByDescending(h => h.SearchedAt)
            .ToListAsync(ct);

        if (allHistory.Count > 20)
        {
            _db.SearchHistory.RemoveRange(allHistory.Skip(20));
        }

        await _db.SaveChangesAsync(ct);
    }

    public async Task<List<SearchHistoryDto>> GetSearchHistoryAsync(Guid userId, int limit = 10, CancellationToken ct = default)
    {
        return await _db.SearchHistory
            .Where(h => h.UserId == userId)
            .OrderByDescending(h => h.SearchedAt)
            .Take(limit)
            .Select(h => new SearchHistoryDto(h.Query, h.SearchedAt))
            .ToListAsync(ct);
    }

    public async Task ClearSearchHistoryAsync(Guid userId, CancellationToken ct = default)
    {
        var items = await _db.SearchHistory
            .Where(h => h.UserId == userId)
            .ToListAsync(ct);
        _db.SearchHistory.RemoveRange(items);
        await _db.SaveChangesAsync(ct);
    }

    public async Task<List<Catalog.TrackDto>> GetTrendingAsync(int limit = 20, CancellationToken ct = default)
    {
        return await _db.Tracks
            .Include(t => t.Album).ThenInclude(a => a.Artist)
            .Include(t => t.Artist)
            .OrderByDescending(t => t.PlayCount)
            .Take(limit)
            .Select(t => Catalog.TrackDto.From(t))
            .ToListAsync(ct);
    }
}

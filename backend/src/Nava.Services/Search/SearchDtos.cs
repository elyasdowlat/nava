using Nava.Core.Entities;
using Nava.Services.Catalog;

namespace Nava.Services.Search;

// --- DTOs ---

public record SearchResults(
    List<TrackDto> Tracks,
    List<AlbumDto> Albums,
    List<ArtistDto> Artists,
    int TotalCount)
{
    public static SearchResults Empty => new([], [], [], 0);
}

public record SearchSuggestion(
    string Text,
    string Type,
    Guid? Id,
    string? Subtitle)
{
    public static SearchSuggestion Track(Track t) => new(t.Title, "track", t.Id, t.Artist?.Name ?? t.Album?.Artist?.Name);
    public static SearchSuggestion Album(Album a) => new(a.Title, "album", a.Id, a.Artist?.Name);
    public static SearchSuggestion Artist(Artist a) => new(a.Name, "artist", a.Id, $"{a.MonthlyListeners:N0} شنونده");
}

public record SearchHistoryDto(string Query, DateTime SearchedAt);

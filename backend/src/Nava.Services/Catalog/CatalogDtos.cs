using Nava.Core.Entities;
using Nava.Core.Enums;

namespace Nava.Services.Catalog;

// --- DTOs ---

public record ArtistDto(Guid Id, string Name, string? LocalizedName, string? Bio, string? ImageUrl, int MonthlyListeners)
{
    public static ArtistDto From(Artist a) => new(a.Id, a.Name, a.LocalizedName, a.Bio, a.ImageUrl, a.MonthlyListeners);
}

public record AlbumDto(
    Guid Id, Guid ArtistId, string ArtistName, string Title, string? LocalizedTitle,
    string? CoverUrl, DateTime ReleaseDate, string Type, bool IsExplicit, int TrackCount)
{
    public static AlbumDto From(Album a) => new(
        a.Id, a.ArtistId, a.Artist?.Name ?? "", a.Title, a.LocalizedTitle,
        a.CoverUrl, a.ReleaseDate, a.Type.ToString(), a.IsExplicit, a.Tracks.Count);
}

public record TrackDto(
    Guid Id, Guid AlbumId, string AlbumTitle, Guid? ArtistId, string ArtistName,
    string Title, string? LocalizedTitle, int TrackNumber, long DurationMs,
    bool IsExplicit, string? PreviewUrl, int PlayCount)
{
    public static TrackDto From(Track t) => new(
        t.Id, t.AlbumId, t.Album?.Title ?? "", t.ArtistId, t.Artist?.Name ?? t.Album?.Artist?.Name ?? "",
        t.Title, t.LocalizedTitle, t.TrackNumber, t.DurationMs,
        t.IsExplicit, t.PreviewUrl, t.PlayCount);
}

public record AlbumDetailDto(
    Guid Id, Guid ArtistId, string ArtistName, string Title, string? LocalizedTitle,
    string? CoverUrl, DateTime ReleaseDate, string Type, bool IsExplicit,
    List<TrackDto> Tracks)
{
    public static AlbumDetailDto From(Album a) => new(
        a.Id, a.ArtistId, a.Artist?.Name ?? "", a.Title, a.LocalizedTitle,
        a.CoverUrl, a.ReleaseDate, a.Type.ToString(), a.IsExplicit,
        a.Tracks.OrderBy(t => t.TrackNumber).Select(TrackDto.From).ToList());
}

public record ArtistDetailDto(
    Guid Id, string Name, string? LocalizedName, string? Bio, string? ImageUrl,
    int MonthlyListeners, List<AlbumDto> Albums, List<TrackDto> TopTracks)
{
    public static ArtistDetailDto From(Artist a) => new(
        a.Id, a.Name, a.LocalizedName, a.Bio, a.ImageUrl, a.MonthlyListeners,
        a.Albums.OrderByDescending(al => al.ReleaseDate).Select(AlbumDto.From).ToList(),
        a.TopTracks.OrderByDescending(t => t.PlayCount).Take(10).Select(TrackDto.From).ToList());
}

public record GenreDto(Guid Id, string Name, string Slug);
public record MoodDto(Guid Id, string Name, string Slug);

/// <summary>
/// متن ترانه — plain text و synced (LRC format).
/// </summary>
public record LyricsDto(
    Guid TrackId,
    string TrackTitle,
    string? PlainLyrics,
    string? SyncedLyrics,
    bool IsSynced)
{
    public static LyricsDto? From(Track t)
    {
        if (string.IsNullOrEmpty(t.Lyrics) && string.IsNullOrEmpty(t.SyncedLyrics))
            return null;
        return new LyricsDto(t.Id, t.Title, t.Lyrics, t.SyncedLyrics, !string.IsNullOrEmpty(t.SyncedLyrics));
    }
}

/// <summary>
/// دادهٔ صفحهٔ خانه — چند curated list در یک response.
/// </summary>
public record DiscoverDto(
    List<AlbumDto> NewReleases,
    List<TrackDto> TopTracks,
    List<GenreDto> Genres,
    List<MoodDto> Moods,
    List<AlbumDto> TrendingAlbums);

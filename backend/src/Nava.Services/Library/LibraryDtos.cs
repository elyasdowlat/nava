using Nava.Core.Entities;
using Nava.Core.Enums;
using Nava.Services.Catalog;

namespace Nava.Services.Library;

// --- DTOs ---

public record PlaylistDto(
    Guid Id, Guid UserId, string Title, string? Description, string? CoverUrl,
    bool IsPublic, int TrackCount, long TotalDurationMs, DateTime CreatedAt)
{
    public static PlaylistDto From(Playlist p) => new(
        p.Id, p.UserId, p.Title, p.Description, p.CoverUrl,
        p.IsPublic, p.Items.Count, p.Items.Sum(i => i.Track?.DurationMs ?? 0), p.CreatedAt);
}

/// <summary>
/// جزئیات پلی‌لیست با فهرست ترک‌ها. بخش ۹.۵ سند MVP-SPEC (playlist_items).
/// </summary>
public record PlaylistDetailDto(
    Guid Id, Guid UserId, string Title, string? Description, string? CoverUrl,
    bool IsPublic, int TrackCount, long TotalDurationMs, DateTime CreatedAt,
    List<PlaylistItemDto> Items)
{
    public static PlaylistDetailDto From(Playlist p) => new(
        p.Id, p.UserId, p.Title, p.Description, p.CoverUrl,
        p.IsPublic, p.Items.Count, p.Items.Sum(i => i.Track?.DurationMs ?? 0), p.CreatedAt,
        p.Items.OrderBy(i => i.Position).Select(PlaylistItemDto.From).ToList());
}

public record PlaylistItemDto(
    Guid Id, Guid PlaylistId, Guid TrackId, int Position, DateTime AddedAt,
    TrackDto Track)
{
    public static PlaylistItemDto From(PlaylistItem i) => new(
        i.Id, i.PlaylistId, i.TrackId, i.Position, i.AddedAt,
        TrackDto.From(i.Track!));
}

public record CreatePlaylistRequest(string Title, string? Description, bool IsPublic = false);
public record UpdatePlaylistRequest(string? Title, string? Description, bool? IsPublic);
public record AddToPlaylistRequest(List<Guid> TrackIds);
public record ReorderItemsRequest(List<Guid> ItemIdsInOrder);

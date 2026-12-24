using Nava.Core.Entities;
using Nava.Services.Catalog;

namespace Nava.Services.Social;

public record UserProfileDto(
    Guid Id,
    string Username,
    string? DisplayName,
    string? AvatarUrl,
    int FollowersCount,
    int FollowingCount,
    int PublicPlaylistsCount)
{
    public static UserProfileDto From(User u, int followers, int following, int playlists) => new(
        u.Id, u.Username, u.DisplayName, u.AvatarUrl, followers, following, playlists);
}

public record ActivityItemDto(
    Guid Id,
    Guid UserId,
    string Username,
    Guid TrackId,
    string TrackTitle,
    string ArtistName,
    DateTime PlayedAt)
{
    public static ActivityItemDto From(Play p) => new(
        p.Id, p.UserId, p.User?.Username ?? "", p.TrackId, p.Track?.Title ?? "",
        p.Track?.Artist?.Name ?? p.Track?.Album?.Artist?.Name ?? "", p.PlayedAt);
}

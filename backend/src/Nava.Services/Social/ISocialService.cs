using Microsoft.EntityFrameworkCore;
using Nava.Core.Entities;
using Nava.Core.Enums;
using Nava.Data;
using Nava.Services.Catalog;
using Nava.Services.Library;

namespace Nava.Services.Social;

/// <summary>
/// ویژگی‌های اجتماعی — پروفایل عمومی، activity feed، دنبال‌کردن کاربران.
/// بخش V2 سند MVP-SPEC.
/// </summary>
public interface ISocialService
{
    Task<UserProfileDto?> GetUserProfileAsync(Guid userId, Guid? requestingUserId, CancellationToken ct = default);
    Task<List<PlaylistDto>> GetPublicPlaylistsAsync(Guid userId, CancellationToken ct = default);
    Task<List<ActivityItemDto>> GetActivityFeedAsync(Guid requestingUserId, int limit = 20, CancellationToken ct = default);
    Task<List<UserProfileDto>> GetFollowingUsersAsync(Guid userId, CancellationToken ct = default);
}

public class SocialService : ISocialService
{
    private readonly NavaDbContext _db;

    public SocialService(NavaDbContext db)
    {
        _db = db;
    }

    public async Task<UserProfileDto?> GetUserProfileAsync(Guid userId, Guid? requestingUserId, CancellationToken ct = default)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == userId, ct);
        if (user is null) return null;

        var followers = await _db.Follows.CountAsync(f => f.TargetType == FollowTargetType.User && f.TargetId == userId, ct);
        var following = await _db.Follows.CountAsync(f => f.UserId == userId && f.TargetType == FollowTargetType.User, ct);
        var publicPlaylists = await _db.Playlists.CountAsync(p => p.UserId == userId && p.IsPublic, ct);

        return UserProfileDto.From(user, followers, following, publicPlaylists);
    }

    public async Task<List<PlaylistDto>> GetPublicPlaylistsAsync(Guid userId, CancellationToken ct = default)
    {
        var playlists = await _db.Playlists
            .Include(p => p.Items).ThenInclude(i => i.Track)
            .Where(p => p.UserId == userId && p.IsPublic)
            .OrderByDescending(p => p.UpdatedAt ?? p.CreatedAt)
            .ToListAsync(ct);

        return playlists.Select(PlaylistDto.From).ToList();
    }

    public async Task<List<ActivityItemDto>> GetActivityFeedAsync(Guid requestingUserId, int limit = 20, CancellationToken ct = default)
    {
        // آیدی کاربرانی که دنبال می‌کنیم
        var followingIds = await _db.Follows
            .Where(f => f.UserId == requestingUserId && f.TargetType == FollowTargetType.User)
            .Select(f => f.TargetId)
            .ToListAsync(ct);

        if (followingIds.Count == 0)
            return [];

        // آخرین پخش‌های کاربران دنبال‌شده
        var activities = await _db.Plays
            .Include(p => p.User)
            .Include(p => p.Track).ThenInclude(t => t.Artist)
            .Include(p => p.Track).ThenInclude(t => t.Album).ThenInclude(a => a.Artist)
            .Where(p => followingIds.Contains(p.UserId))
            .OrderByDescending(p => p.PlayedAt)
            .Take(limit)
            .Select(p => new ActivityItemDto(
                p.Id, p.UserId, p.User!.Username,
                p.TrackId, p.Track!.Title,
                p.Track.Artist!.Name != null ? p.Track.Artist.Name :
                    (p.Track.Album != null && p.Track.Album.Artist != null ? p.Track.Album.Artist.Name : ""),
                p.PlayedAt))
            .ToListAsync(ct);

        return activities;
    }

    public async Task<List<UserProfileDto>> GetFollowingUsersAsync(Guid userId, CancellationToken ct = default)
    {
        var followingIds = await _db.Follows
            .Where(f => f.UserId == userId && f.TargetType == FollowTargetType.User)
            .Select(f => f.TargetId)
            .ToListAsync(ct);

        if (followingIds.Count == 0) return [];

        var users = await _db.Users
            .Where(u => followingIds.Contains(u.Id))
            .ToListAsync(ct);

        var result = new List<UserProfileDto>();
        foreach (var u in users)
        {
            var followers = await _db.Follows.CountAsync(f => f.TargetType == FollowTargetType.User && f.TargetId == u.Id, ct);
            var following = await _db.Follows.CountAsync(f => f.UserId == u.Id && f.TargetType == FollowTargetType.User, ct);
            var publicPlaylists = await _db.Playlists.CountAsync(p => p.UserId == u.Id && p.IsPublic, ct);
            result.Add(UserProfileDto.From(u, followers, following, publicPlaylists));
        }

        return result;
    }
}

using Microsoft.EntityFrameworkCore;
using Nava.Core.Entities;
using Nava.Core.Enums;
using Nava.Data;
using Nava.Services.Catalog;

namespace Nava.Services.Library;

public interface ILibraryService
{
    // Likes
    Task LikeTrackAsync(Guid userId, Guid trackId, CancellationToken ct = default);
    Task UnlikeTrackAsync(Guid userId, Guid trackId, CancellationToken ct = default);
    Task<List<Catalog.TrackDto>> GetLikedTracksAsync(Guid userId, int page = 1, int pageSize = 50, CancellationToken ct = default);

    // Playlists
    Task<List<PlaylistDto>> GetMyPlaylistsAsync(Guid userId, CancellationToken ct = default);
    Task<PlaylistDto?> GetPlaylistAsync(Guid id, Guid? requestingUserId, CancellationToken ct = default);
    Task<PlaylistDetailDto?> GetPlaylistDetailAsync(Guid id, Guid? requestingUserId, CancellationToken ct = default);
    Task<PlaylistDto> CreatePlaylistAsync(Guid userId, CreatePlaylistRequest req, CancellationToken ct = default);
    Task<PlaylistDto?> UpdatePlaylistAsync(Guid id, Guid userId, UpdatePlaylistRequest req, CancellationToken ct = default);
    Task<bool> DeletePlaylistAsync(Guid id, Guid userId, CancellationToken ct = default);
    Task<PlaylistDto?> AddTracksAsync(Guid playlistId, Guid userId, AddToPlaylistRequest req, CancellationToken ct = default);
    Task<bool> RemoveItemAsync(Guid playlistId, Guid itemId, Guid userId, CancellationToken ct = default);
    Task<bool> ReorderItemsAsync(Guid playlistId, Guid userId, ReorderItemsRequest req, CancellationToken ct = default);

    // Follows
    Task FollowAsync(Guid userId, FollowTargetType type, Guid targetId, CancellationToken ct = default);
    Task UnfollowAsync(Guid userId, FollowTargetType type, Guid targetId, CancellationToken ct = default);
    Task<bool> IsFollowingAsync(Guid userId, FollowTargetType type, Guid targetId, CancellationToken ct = default);
    Task<List<Guid>> GetFollowingIdsAsync(Guid userId, FollowTargetType type, CancellationToken ct = default);

    // History
    Task<List<Catalog.TrackDto>> GetRecentlyPlayedAsync(Guid userId, int limit = 50, CancellationToken ct = default);
}

public class LibraryService : ILibraryService
{
    private readonly NavaDbContext _db;

    public LibraryService(NavaDbContext db)
    {
        _db = db;
    }

    // --- Likes ---

    public async Task LikeTrackAsync(Guid userId, Guid trackId, CancellationToken ct = default)
    {
        if (!await _db.Tracks.AnyAsync(t => t.Id == trackId, ct))
            throw new InvalidOperationException("ترک یافت نشد.");

        if (await _db.Likes.AnyAsync(l => l.UserId == userId && l.TrackId == trackId, ct))
            return; // idempotent

        _db.Likes.Add(new Like { UserId = userId, TrackId = trackId });
        await _db.SaveChangesAsync(ct);
    }

    public async Task UnlikeTrackAsync(Guid userId, Guid trackId, CancellationToken ct = default)
    {
        var like = await _db.Likes.FirstOrDefaultAsync(l => l.UserId == userId && l.TrackId == trackId, ct);
        if (like is null) return;

        _db.Likes.Remove(like);
        await _db.SaveChangesAsync(ct);
    }

    public async Task<List<Catalog.TrackDto>> GetLikedTracksAsync(Guid userId, int page = 1, int pageSize = 50, CancellationToken ct = default)
    {
        var query = _db.Likes
            .Include(l => l.Track).ThenInclude(t => t.Album).ThenInclude(a => a.Artist)
            .Include(l => l.Track).ThenInclude(t => t.Artist)
            .Where(l => l.UserId == userId)
            .OrderByDescending(l => l.CreatedAt);

        var likes = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(ct);

        return likes.Select(l => Catalog.TrackDto.From(l.Track!)).ToList();
    }

    // --- Playlists ---

    public async Task<List<PlaylistDto>> GetMyPlaylistsAsync(Guid userId, CancellationToken ct = default)
    {
        var playlists = await _db.Playlists
            .Include(p => p.Items).ThenInclude(i => i.Track)
            .Where(p => p.UserId == userId)
            .OrderByDescending(p => p.UpdatedAt ?? p.CreatedAt)
            .ToListAsync(ct);

        return playlists.Select(PlaylistDto.From).ToList();
    }

    public async Task<PlaylistDto?> GetPlaylistAsync(Guid id, Guid? requestingUserId, CancellationToken ct = default)
    {
        var playlist = await _db.Playlists
            .AsNoTracking()
            .Include(p => p.Items).ThenInclude(i => i.Track).ThenInclude(t => t.Album).ThenInclude(a => a.Artist)
            .Include(p => p.Items).ThenInclude(i => i.Track).ThenInclude(t => t.Artist)
            .FirstOrDefaultAsync(p => p.Id == id, ct);

        if (playlist is null) return null;

        // بررسی دسترسی
        if (!playlist.IsPublic && playlist.UserId != requestingUserId)
            return null;

        return PlaylistDto.From(playlist);
    }

    public async Task<PlaylistDetailDto?> GetPlaylistDetailAsync(Guid id, Guid? requestingUserId, CancellationToken ct = default)
    {
        var playlist = await _db.Playlists
            .AsNoTracking()
            .Include(p => p.Items).ThenInclude(i => i.Track).ThenInclude(t => t.Album).ThenInclude(a => a.Artist)
            .Include(p => p.Items).ThenInclude(i => i.Track).ThenInclude(t => t.Artist)
            .FirstOrDefaultAsync(p => p.Id == id, ct);

        if (playlist is null) return null;
        if (!playlist.IsPublic && playlist.UserId != requestingUserId)
            return null;

        return PlaylistDetailDto.From(playlist);
    }

    public async Task<PlaylistDto> CreatePlaylistAsync(Guid userId, CreatePlaylistRequest req, CancellationToken ct = default)
    {
        var playlist = new Playlist
        {
            UserId = userId,
            Title = req.Title,
            Description = req.Description,
            IsPublic = req.IsPublic
        };

        _db.Playlists.Add(playlist);
        await _db.SaveChangesAsync(ct);

        return PlaylistDto.From(playlist);
    }

    public async Task<PlaylistDto?> UpdatePlaylistAsync(Guid id, Guid userId, UpdatePlaylistRequest req, CancellationToken ct = default)
    {
        var playlist = await _db.Playlists.FirstOrDefaultAsync(p => p.Id == id && p.UserId == userId, ct);
        if (playlist is null) return null;

        if (req.Title is not null) playlist.Title = req.Title;
        if (req.Description is not null) playlist.Description = req.Description;
        if (req.IsPublic.HasValue) playlist.IsPublic = req.IsPublic.Value;
        playlist.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);
        return PlaylistDto.From(playlist);
    }

    public async Task<bool> DeletePlaylistAsync(Guid id, Guid userId, CancellationToken ct = default)
    {
        var playlist = await _db.Playlists.FirstOrDefaultAsync(p => p.Id == id && p.UserId == userId, ct);
        if (playlist is null) return false;

        _db.Playlists.Remove(playlist);
        await _db.SaveChangesAsync(ct);
        return true;
    }

    public async Task<PlaylistDto?> AddTracksAsync(Guid playlistId, Guid userId, AddToPlaylistRequest req, CancellationToken ct = default)
    {
        // بررسی مالکیت
        var playlist = await _db.Playlists
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.Id == playlistId && p.UserId == userId, ct);
        if (playlist is null) return null;

        // اعتبارسنجی وجود ترک‌ها
        var validTrackIds = await _db.Tracks
            .Where(t => req.TrackIds.Contains(t.Id))
            .Select(t => t.Id)
            .ToListAsync(ct);

        // یافتن position بعدی
        var maxPosition = await _db.PlaylistItems
            .Where(pi => pi.PlaylistId == playlistId)
            .MaxAsync(pi => (int?)pi.Position) ?? 0;

        // یافتن آیتم‌های موجود برای جلوگیری از duplicate
        var existingTrackIds = await _db.PlaylistItems
            .Where(pi => pi.PlaylistId == playlistId && req.TrackIds.Contains(pi.TrackId))
            .Select(pi => pi.TrackId)
            .ToListAsync(ct);

        var toAdd = validTrackIds
            .Except(existingTrackIds)
            .Select(trackId => new PlaylistItem
            {
                PlaylistId = playlistId,
                TrackId = trackId,
                Position = ++maxPosition,
                AddedAt = DateTime.UtcNow
            })
            .ToList();

        if (toAdd.Count > 0)
        {
            _db.PlaylistItems.AddRange(toAdd);
            await _db.SaveChangesAsync(ct);
        }

        // به‌روزرسانی UpdatedAt با یک UPDATE صریح
        await _db.Playlists
            .Where(p => p.Id == playlistId)
            .ExecuteUpdateAsync(s => s.SetProperty(p => p.UpdatedAt, DateTime.UtcNow), ct);

        return await GetPlaylistAsync(playlistId, userId, ct);
    }

    public async Task<bool> RemoveItemAsync(Guid playlistId, Guid itemId, Guid userId, CancellationToken ct = default)
    {
        // بررسی مالکیت پلی‌لیست
        var owns = await _db.Playlists.AnyAsync(p => p.Id == playlistId && p.UserId == userId, ct);
        if (!owns) return false;

        var item = await _db.PlaylistItems
            .FirstOrDefaultAsync(pi => pi.Id == itemId && pi.PlaylistId == playlistId, ct);
        if (item is null) return false;

        var removedPosition = item.Position;
        _db.PlaylistItems.Remove(item);

        // به‌روزرسانی position آیتم‌های بعدی
        await _db.PlaylistItems
            .Where(pi => pi.PlaylistId == playlistId && pi.Position > removedPosition)
            .ExecuteUpdateAsync(s => s.SetProperty(pi => pi.Position, pi => pi.Position - 1), ct);

        await _db.SaveChangesAsync(ct);

        await _db.Playlists
            .Where(p => p.Id == playlistId)
            .ExecuteUpdateAsync(s => s.SetProperty(p => p.UpdatedAt, DateTime.UtcNow), ct);

        return true;
    }

    public async Task<bool> ReorderItemsAsync(Guid playlistId, Guid userId, ReorderItemsRequest req, CancellationToken ct = default)
    {
        var playlist = await _db.Playlists
            .Include(p => p.Items)
            .FirstOrDefaultAsync(p => p.Id == playlistId && p.UserId == userId, ct);
        if (playlist is null) return false;

        for (var i = 0; i < req.ItemIdsInOrder.Count; i++)
        {
            var itemId = req.ItemIdsInOrder[i];
            var item = playlist.Items.FirstOrDefault(it => it.Id == itemId);
            if (item is not null) item.Position = i + 1;
        }

        playlist.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
        return true;
    }

    // --- Follows ---

    public async Task FollowAsync(Guid userId, FollowTargetType type, Guid targetId, CancellationToken ct = default)
    {
        if (await _db.Follows.AnyAsync(f => f.UserId == userId && f.TargetType == type && f.TargetId == targetId, ct))
            return;

        _db.Follows.Add(new Follow { UserId = userId, TargetType = type, TargetId = targetId });
        await _db.SaveChangesAsync(ct);
    }

    public async Task UnfollowAsync(Guid userId, FollowTargetType type, Guid targetId, CancellationToken ct = default)
    {
        var follow = await _db.Follows.FirstOrDefaultAsync(
            f => f.UserId == userId && f.TargetType == type && f.TargetId == targetId, ct);
        if (follow is null) return;

        _db.Follows.Remove(follow);
        await _db.SaveChangesAsync(ct);
    }

    public async Task<bool> IsFollowingAsync(Guid userId, FollowTargetType type, Guid targetId, CancellationToken ct = default)
        => await _db.Follows.AnyAsync(f => f.UserId == userId && f.TargetType == type && f.TargetId == targetId, ct);

    public async Task<List<Guid>> GetFollowingIdsAsync(Guid userId, FollowTargetType type, CancellationToken ct = default)
        => await _db.Follows
            .Where(f => f.UserId == userId && f.TargetType == type)
            .Select(f => f.TargetId)
            .ToListAsync(ct);

    // --- History ---

    public async Task<List<Catalog.TrackDto>> GetRecentlyPlayedAsync(Guid userId, int limit = 50, CancellationToken ct = default)
    {
        var plays = await _db.Plays
            .Include(p => p.Track).ThenInclude(t => t.Album).ThenInclude(a => a.Artist)
            .Include(p => p.Track).ThenInclude(t => t.Artist)
            .Where(p => p.UserId == userId)
            .OrderByDescending(p => p.PlayedAt)
            .Take(limit)
            .ToListAsync(ct);

        return plays.Select(p => Catalog.TrackDto.From(p.Track!)).ToList();
    }
}

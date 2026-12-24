using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nava.Api.Auth;
using Nava.Core.Enums;
using Nava.Services.Library;

namespace Nava.Api.Controllers;

/// <summary>
/// کتابخانهٔ کاربر: پسندها، پلی‌لیست‌ها، دنبال‌شدگان، تاریخچهٔ پخش.
/// بخش F-06, F-07, F-08, F-09 سند MVP-SPEC.
/// </summary>
[ApiController]
[Route("library")]
[Authorize]
public class LibraryController : ControllerBase
{
    private readonly ILibraryService _library;
    private readonly ICurrentUser _user;

    public LibraryController(ILibraryService library, ICurrentUser user)
    {
        _library = library;
        _user = user;
    }

    // --- Likes ---

    [HttpGet("tracks")]
    public async Task<IActionResult> GetLikedTracks([FromQuery] int page = 1, [FromQuery] int pageSize = 50, CancellationToken ct = default)
    {
        return Ok(await _library.GetLikedTracksAsync(_user.UserId!.Value, page, pageSize, ct));
    }

    [HttpPost("tracks/{trackId:guid}/like")]
    public async Task<IActionResult> LikeTrack(Guid trackId, CancellationToken ct)
    {
        try
        {
            await _library.LikeTrackAsync(_user.UserId!.Value, trackId, ct);
            return Ok(new { message = "پسندیده شد." });
        }
        catch (Exception ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    [HttpDelete("tracks/{trackId:guid}/like")]
    public async Task<IActionResult> UnlikeTrack(Guid trackId, CancellationToken ct)
    {
        await _library.UnlikeTrackAsync(_user.UserId!.Value, trackId, ct);
        return Ok(new { message = "پسندیده برداشته شد." });
    }

    // --- Playlists ---

    [HttpGet("playlists")]
    public async Task<IActionResult> GetMyPlaylists(CancellationToken ct)
        => Ok(await _library.GetMyPlaylistsAsync(_user.UserId!.Value, ct));

    [HttpPost("playlists")]
    public async Task<IActionResult> CreatePlaylist(CreatePlaylistRequest req, CancellationToken ct)
    {
        var playlist = await _library.CreatePlaylistAsync(_user.UserId!.Value, req, ct);
        return CreatedAtAction(nameof(GetPlaylist), new { id = playlist.Id }, playlist);
    }

    [HttpGet("playlists/{id:guid}")]
    public async Task<IActionResult> GetPlaylist(Guid id, CancellationToken ct)
    {
        var playlist = await _library.GetPlaylistAsync(id, _user.UserId, ct);
        return playlist is null ? NotFound() : Ok(playlist);
    }

    /// <summary>جزئیات پلی‌لیست با فهرست ترک‌ها.</summary>
    [HttpGet("playlists/{id:guid}/detail")]
    public async Task<IActionResult> GetPlaylistDetail(Guid id, CancellationToken ct)
    {
        var playlist = await _library.GetPlaylistDetailAsync(id, _user.UserId, ct);
        return playlist is null ? NotFound() : Ok(playlist);
    }

    [HttpPatch("playlists/{id:guid}")]
    public async Task<IActionResult> UpdatePlaylist(Guid id, UpdatePlaylistRequest req, CancellationToken ct)
    {
        var playlist = await _library.UpdatePlaylistAsync(id, _user.UserId!.Value, req, ct);
        return playlist is null ? NotFound() : Ok(playlist);
    }

    [HttpDelete("playlists/{id:guid}")]
    public async Task<IActionResult> DeletePlaylist(Guid id, CancellationToken ct)
    {
        var ok = await _library.DeletePlaylistAsync(id, _user.UserId!.Value, ct);
        return ok ? Ok(new { message = "حذف شد." }) : NotFound();
    }

    [HttpPost("playlists/{id:guid}/items")]
    public async Task<IActionResult> AddTracks(Guid id, AddToPlaylistRequest req, CancellationToken ct)
    {
        var playlist = await _library.AddTracksAsync(id, _user.UserId!.Value, req, ct);
        return playlist is null ? NotFound() : Ok(playlist);
    }

    /// <summary>حذف یک آیتم از پلی‌لیست.</summary>
    [HttpDelete("playlists/{id:guid}/items/{itemId:guid}")]
    public async Task<IActionResult> RemoveItem(Guid id, Guid itemId, CancellationToken ct)
    {
        var ok = await _library.RemoveItemAsync(id, itemId, _user.UserId!.Value, ct);
        return ok ? Ok(new { message = "آیتم حذف شد." }) : NotFound();
    }

    [HttpPost("playlists/{id:guid}/reorder")]
    public async Task<IActionResult> Reorder(Guid id, ReorderItemsRequest req, CancellationToken ct)
    {
        var ok = await _library.ReorderItemsAsync(id, _user.UserId!.Value, req, ct);
        return ok ? Ok(new { message = "ترتیب به‌روز شد." }) : NotFound();
    }

    // --- Follows ---

    [HttpPost("follow")]
    public async Task<IActionResult> Follow([FromBody] FollowRequest req, CancellationToken ct)
    {
        await _library.FollowAsync(_user.UserId!.Value, req.TargetType, req.TargetId, ct);
        return Ok(new { message = "دنبال شد.", following = true });
    }

    [HttpDelete("follow/{targetType}/{targetId:guid}")]
    public async Task<IActionResult> Unfollow(string targetType, Guid targetId, CancellationToken ct)
    {
        if (!Enum.TryParse<FollowTargetType>(targetType, true, out var type))
            return BadRequest(new { error = "نوع هدف نامعتبر است." });

        await _library.UnfollowAsync(_user.UserId!.Value, type, targetId, ct);
        return Ok(new { message = "دنبال‌نشدن لغو شد.", following = false });
    }

    /// <summary>بررسی وضعیت دنبال‌کردن یک هدف.</summary>
    [HttpGet("follow/{targetType}/{targetId:guid}")]
    public async Task<IActionResult> IsFollowing(string targetType, Guid targetId, CancellationToken ct)
    {
        if (!Enum.TryParse<FollowTargetType>(targetType, true, out var type))
            return BadRequest(new { error = "نوع هدف نامعتبر است." });

        var following = await _library.IsFollowingAsync(_user.UserId!.Value, type, targetId, ct);
        return Ok(new { following });
    }

    // --- History ---

    [HttpGet("recently-played")]
    public async Task<IActionResult> GetRecentlyPlayed([FromQuery] int limit = 50, CancellationToken ct = default)
        => Ok(await _library.GetRecentlyPlayedAsync(_user.UserId!.Value, limit, ct));
}

public record FollowRequest(FollowTargetType TargetType, Guid TargetId);

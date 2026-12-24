using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nava.Api.Auth;
using Nava.Services.Social;

namespace Nava.Api.Controllers;

/// <summary>
/// ویژگی‌های اجتماعی — پروفایل عمومی، activity feed، دنبال‌کردن کاربران.
/// بخش V2 سند MVP-SPEC.
/// </summary>
[ApiController]
[Route("social")]
public class SocialController : ControllerBase
{
    private readonly ISocialService _social;
    private readonly ICurrentUser _user;

    public SocialController(ISocialService social, ICurrentUser user)
    {
        _social = social;
        _user = user;
    }

    /// <summary>پروفایل عمومی یک کاربر.</summary>
    [HttpGet("users/{id:guid}")]
    public async Task<IActionResult> GetUserProfile(Guid id, CancellationToken ct)
    {
        var profile = await _social.GetUserProfileAsync(id, _user.UserId, ct);
        return profile is null ? NotFound() : Ok(profile);
    }

    /// <summary>پلی‌لیست‌های عمومی یک کاربر.</summary>
    [HttpGet("users/{id:guid}/playlists")]
    public async Task<IActionResult> GetPublicPlaylists(Guid id, CancellationToken ct)
    {
        var playlists = await _social.GetPublicPlaylistsAsync(id, ct);
        return Ok(playlists);
    }

    /// <summary>Activity feed — پخش‌های اخیر کاربران دنبال‌شده.</summary>
    [HttpGet("feed")]
    [Authorize]
    public async Task<IActionResult> GetFeed([FromQuery] int limit = 20, CancellationToken ct = default)
    {
        var feed = await _social.GetActivityFeedAsync(_user.UserId!.Value, limit, ct);
        return Ok(feed);
    }

    /// <summary>کاربرانی که دنبال می‌کنم.</summary>
    [HttpGet("following")]
    [Authorize]
    public async Task<IActionResult> GetFollowing(CancellationToken ct)
    {
        var following = await _social.GetFollowingUsersAsync(_user.UserId!.Value, ct);
        return Ok(following);
    }
}

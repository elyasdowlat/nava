using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nava.Api.Auth;
using Nava.Services.Notifications;

namespace Nava.Api.Controllers;

/// <summary>
/// اعلان‌های کاربر — V2.
/// </summary>
[ApiController]
[Route("notifications")]
[Authorize]
public class NotificationsController : ControllerBase
{
    private readonly INotificationService _notifs;
    private readonly ICurrentUser _user;

    public NotificationsController(INotificationService notifs, ICurrentUser user)
    {
        _notifs = notifs;
        _user = user;
    }

    [HttpGet]
    public async Task<IActionResult> GetNotifications([FromQuery] int limit = 20, CancellationToken ct = default)
    {
        var notifs = await _notifs.GetNotificationsAsync(_user.UserId!.Value, limit, ct);
        return Ok(notifs);
    }

    [HttpGet("unread-count")]
    public async Task<IActionResult> GetUnreadCount(CancellationToken ct)
    {
        var count = await _notifs.GetUnreadCountAsync(_user.UserId!.Value, ct);
        return Ok(new { count });
    }

    [HttpPost("{id:guid}/read")]
    public async Task<IActionResult> MarkAsRead(Guid id, CancellationToken ct)
    {
        await _notifs.MarkAsReadAsync(id, _user.UserId!.Value, ct);
        return Ok(new { message = "خوانده شد." });
    }

    [HttpPost("read-all")]
    public async Task<IActionResult> MarkAllAsRead(CancellationToken ct)
    {
        await _notifs.MarkAllAsReadAsync(_user.UserId!.Value, ct);
        return Ok(new { message = "همه خوانده شدند." });
    }
}

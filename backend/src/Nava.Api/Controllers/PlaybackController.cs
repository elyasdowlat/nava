using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Nava.Api.Auth;
using Nava.Core.Entities;
using Nava.Core.Enums;
using Nava.Data;
using Nava.Services.Playback;

namespace Nava.Api.Controllers;

/// <summary>
/// ثبت فعالیت پخش (شروع، پیشرفت، تکمیل) و تاریخچه.
/// بخش F-04, F-09 سند MVP-SPEC.
/// </summary>
[ApiController]
[Route("playback")]
[Authorize]
public class PlaybackController : ControllerBase
{
    private readonly IPlaybackService _playback;
    private readonly ICurrentUser _user;
    private readonly NavaDbContext _db;

    public PlaybackController(IPlaybackService playback, ICurrentUser user, NavaDbContext db)
    {
        _playback = playback;
        _user = user;
        _db = db;
    }

    public record StartRequest(Guid TrackId, PlaybackContext Context = PlaybackContext.Direct, Guid? ContextId = null);

    [HttpPost("start")]
    public async Task<IActionResult> Start(StartRequest req, CancellationToken ct)
    {
        try
        {
            await _playback.RecordStartAsync(_user.UserId!.Value, req.TrackId, req.Context, req.ContextId, ct);
            return Ok(new { message = "پخش ثبت شد." });
        }
        catch (Exception ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    public record ProgressRequest(Guid TrackId, long PositionMs);

    [HttpPost("progress")]
    public async Task<IActionResult> Progress(ProgressRequest req, CancellationToken ct)
    {
        await _playback.RecordProgressAsync(_user.UserId!.Value, req.TrackId, req.PositionMs, ct);
        return Ok(new { message = "ثبت شد." });
    }

    public record CompleteRequest(Guid TrackId, long PlayedMs, PlaybackContext Context = PlaybackContext.Direct, Guid? ContextId = null);

    [HttpPost("complete")]
    public async Task<IActionResult> Complete(CompleteRequest req, CancellationToken ct)
    {
        await _playback.RecordCompleteAsync(_user.UserId!.Value, req.TrackId, req.PlayedMs, req.Context, req.ContextId, ct);
        return Ok(new { message = "تکمیل شد." });
    }

    /// <summary>
    /// همگام‌سازی batch از plays ثبت‌شدهٔ آفلاین.
    /// وقتی کاربر آنلاین می‌شود، تمام plays آفلاین را در یک درخواست ارسال می‌کند.
    /// </summary>
    public record BatchSyncRequest(List<BatchPlayItem> Plays);
    public record BatchPlayItem(Guid TrackId, DateTime PlayedAt, long DurationPlayedMs, PlaybackContext Context, Guid? ContextId);

    [HttpPost("batch-sync")]
    public async Task<IActionResult> BatchSync(BatchSyncRequest req, CancellationToken ct)
    {
        if (req.Plays is null || req.Plays.Count == 0)
            return Ok(new { message = "چیزی برای sync نیست.", synced = 0 });

        var userId = _user.UserId!.Value;
        var synced = 0;

        foreach (var item in req.Plays)
        {
            // بررسی وجود ترک
            var trackExists = await _db.Tracks.AnyAsync(t => t.Id == item.TrackId, ct);
            if (!trackExists) continue;

            _db.Plays.Add(new Play
            {
                UserId = userId,
                TrackId = item.TrackId,
                PlayedAt = item.PlayedAt,
                DurationPlayedMs = item.DurationPlayedMs,
                Context = item.Context,
                ContextId = item.ContextId
            });
            synced++;
        }

        if (synced > 0)
            await _db.SaveChangesAsync(ct);

        return Ok(new { message = $"همگام‌سازی انجام شد.", synced, total = req.Plays.Count });
    }
}

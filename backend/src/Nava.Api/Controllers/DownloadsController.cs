using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Nava.Api.Auth;
using Nava.Core.Entities;
using Nava.Data;

namespace Nava.Api.Controllers;

/// <summary>
/// دانلود آهنگ‌ها برای پخش آفلاین — فقط برای اعضای Premium.
/// بخش V2: حالت آفلاین.
/// </summary>
[ApiController]
[Route("library/downloads")]
[Authorize(Policy = "Premium")]
public class DownloadsController : ControllerBase
{
    private readonly NavaDbContext _db;
    private readonly ICurrentUser _user;
    private readonly IWebHostEnvironment _env;

    public DownloadsController(NavaDbContext db, ICurrentUser user, IWebHostEnvironment env)
    {
        _db = db;
        _user = user;
        _env = env;
    }

    /// <summary>دریافت URL دانلود فایل صوتی یک ترک (Premium فقط).</summary>
    [HttpGet("{trackId:guid}")]
    public async Task<IActionResult> GetDownloadUrl(Guid trackId, [FromQuery] string quality = "Standard", CancellationToken ct = default)
    {
        var track = await _db.Tracks
            .Include(t => t.AudioFiles)
            .FirstOrDefaultAsync(t => t.Id == trackId, ct);

        if (track is null)
            return NotFound(new { error = "ترک یافت نشد." });

        // پیدا کردن فایل صوتی با کیفیت درخواستی
        var audioFile = track.AudioFiles.FirstOrDefault(a => a.Quality.ToString() == quality)
                        ?? track.AudioFiles.FirstOrDefault();

        if (audioFile is null)
            return NotFound(new { error = "فایل صوتی یافت نشد." });

        // فایل در wwwroot/samples/ ذخیره شده — URL نسبی برمی‌گردانیم
        return Ok(new
        {
            trackId = track.Id,
            title = track.Title,
            downloadUrl = audioFile.ManifestUrl,
            quality = audioFile.Quality.ToString(),
            codec = audioFile.Codec,
            bitrateKbps = audioFile.BitrateKbps,
            durationMs = track.DurationMs
        });
    }

    /// <summary>ثبت metadata دانلود (برای tracking و sync).</summary>
    [HttpPost("{trackId:guid}")]
    public async Task<IActionResult> RecordDownload(Guid trackId, CancellationToken ct)
    {
        var trackExists = await _db.Tracks.AnyAsync(t => t.Id == trackId, ct);
        if (!trackExists)
            return NotFound(new { error = "ترک یافت نشد." });

        // ذخیره metadata دانلود در جدول downloads (در V2)
        // فعلاً فقط تأیید می‌کنیم
        return Ok(new
        {
            message = "دانلود ثبت شد.",
            trackId,
            downloadedAt = DateTime.UtcNow,
            expiresAt = DateTime.UtcNow.AddDays(30) // دانلود بعد از ۳۰ روز منقضی می‌شود
        });
    }

    /// <summary>لیست ترک‌های دانلودشدهٔ کاربر (metadata).</summary>
    [HttpGet]
    public async Task<IActionResult> GetDownloads(CancellationToken ct)
    {
        // در V2: از جدول downloads بخوان
        // فعلاً لیست پسندیده‌ها را برمی‌گردانیم به‌عنوان reference
        var likedTracks = await _db.Likes
            .Include(l => l.Track).ThenInclude(t => t.Album).ThenInclude(a => a.Artist)
            .Include(l => l.Track).ThenInclude(t => t.Artist)
            .Where(l => l.UserId == _user.UserId)
            .OrderByDescending(l => l.CreatedAt)
            .Select(l => new
            {
                l.Track.Id,
                l.Track.Title,
                ArtistName = l.Track.Artist!.Name != null ? l.Track.Artist.Name : (l.Track.Album != null && l.Track.Album.Artist != null ? l.Track.Album.Artist.Name : ""),
                l.Track.DurationMs,
                l.Track.PreviewUrl
            })
            .ToListAsync(ct);

        return Ok(new { downloads = likedTracks, count = likedTracks.Count });
    }
}

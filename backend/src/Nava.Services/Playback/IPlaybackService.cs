using Microsoft.EntityFrameworkCore;
using Nava.Core.Entities;
using Nava.Core.Enums;
using Nava.Data;

namespace Nava.Services.Playback;

public interface IPlaybackService
{
    Task RecordStartAsync(Guid userId, Guid trackId, PlaybackContext ctx, Guid? contextId, CancellationToken ct = default);
    Task RecordProgressAsync(Guid userId, Guid trackId, long positionMs, CancellationToken ct = default);
    Task RecordCompleteAsync(Guid userId, Guid trackId, long playedMs, PlaybackContext ctx, Guid? contextId, CancellationToken ct = default);
}

public class PlaybackService : IPlaybackService
{
    private readonly NavaDbContext _db;

    public PlaybackService(NavaDbContext db)
    {
        _db = db;
    }

    public async Task RecordStartAsync(Guid userId, Guid trackId, PlaybackContext ctx, Guid? contextId, CancellationToken ct = default)
    {
        var track = await _db.Tracks.FirstOrDefaultAsync(t => t.Id == trackId, ct);
        if (track is null) throw new InvalidOperationException("ترک یافت نشد.");

        // افزایش شمارندهٔ پخش
        track.PlayCount++;

        _db.Plays.Add(new Play
        {
            UserId = userId,
            TrackId = trackId,
            Context = ctx,
            ContextId = contextId,
            PlayedAt = DateTime.UtcNow
        });

        await _db.SaveChangesAsync(ct);
    }

    public Task RecordProgressAsync(Guid userId, Guid trackId, long positionMs, CancellationToken ct = default)
    {
        // در V1 فعلا nothing — فقط اگر بخواهیم real-time progress را در Redis ذخیره کنیم.
        // در V2 می‌توانیم آخرین position هر کاربر را در Redis نگه‌داری کنیم برای resume.
        return Task.CompletedTask;
    }

    public async Task RecordCompleteAsync(Guid userId, Guid trackId, long playedMs, PlaybackContext ctx, Guid? contextId, CancellationToken ct = default)
    {
        var play = await _db.Plays
            .OrderByDescending(p => p.PlayedAt)
            .FirstOrDefaultAsync(p => p.UserId == userId && p.TrackId == trackId, ct);

        if (play is not null)
        {
            play.DurationPlayedMs = playedMs;
            await _db.SaveChangesAsync(ct);
        }
    }
}

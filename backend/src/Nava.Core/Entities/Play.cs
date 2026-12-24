using Nava.Core.Enums;

namespace Nava.Core.Entities;

/// <summary>
/// رکورد پخش یک ترک توسط کاربر (تاریخچه). بخش ۹.۵ سند MVP-SPEC.
/// </summary>
public class Play
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid UserId { get; set; }
    public User? User { get; set; }

    public Guid TrackId { get; set; }
    public Track? Track { get; set; }

    public DateTime PlayedAt { get; set; } = DateTime.UtcNow;

    /// <summary>مدت زمان واقعی شنیده‌شده بر حسب میلی‌ثانیه.</summary>
    public long DurationPlayedMs { get; set; }

    public PlaybackContext Context { get; set; } = PlaybackContext.Direct;

    /// <summary>در صورت پخش از پلی‌لیست/آلبوم: شناسهٔ آن.</summary>
    public Guid? ContextId { get; set; }
}

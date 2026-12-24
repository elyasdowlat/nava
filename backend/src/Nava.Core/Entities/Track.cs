namespace Nava.Core.Entities;

/// <summary>
/// ترک موسیقی. هر ترک متعلق به یک آلبوم است.
/// </summary>
public class Track
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid AlbumId { get; set; }
    public Album? Album { get; set; }

    /// <summary>در صورت ترک‌های برتر هنرمند که جزء آلبوم نیستند.</summary>
    public Guid? ArtistId { get; set; }
    public Artist? Artist { get; set; }

    public string Title { get; set; } = string.Empty;
    public string? LocalizedTitle { get; set; }

    public int TrackNumber { get; set; }
    public long DurationMs { get; set; }
    public bool IsExplicit { get; set; }

    /// <summary>URL پیش‌نمایش ۳۰ ثانیه‌ای (هم برای مهمان).</summary>
    public string? PreviewUrl { get; set; }

    public int PlayCount { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    /// <summary>متن ترانهٔ ساده (plain text).</summary>
    public string? Lyrics { get; set; }

    /// <summary>
    /// متن ترانهٔ همگام‌سازی‌شده در فرمت LRC.
    /// فرمت: [mm:ss.xx]text
    /// مثال: [00:12.50]اولین خط
    /// </summary>
    public string? SyncedLyrics { get; set; }

    // Navigation
    public ICollection<AudioFile> AudioFiles { get; set; } = new List<AudioFile>();
    public ICollection<Genre> Genres { get; set; } = new List<Genre>();
    public ICollection<Mood> Moods { get; set; } = new List<Mood>();
    public ICollection<Like> Likes { get; set; } = new List<Like>();
    public ICollection<Play> Plays { get; set; } = new List<Play>();
    public ICollection<PlaylistItem> PlaylistItems { get; set; } = new List<PlaylistItem>();
}

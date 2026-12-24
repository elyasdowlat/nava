namespace Nava.Core.Entities;

/// <summary>
/// پلی‌لیست کاربر.
/// </summary>
public class Playlist
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid UserId { get; set; }
    public User? User { get; set; }

    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string? CoverUrl { get; set; }

    public bool IsPublic { get; set; } = false;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }

    // Navigation
    public ICollection<PlaylistItem> Items { get; set; } = new List<PlaylistItem>();
}

/// <summary>
/// آیتم پلی‌لیست — ارتباط بین پلی‌لیست و ترک با ترتیب.
/// </summary>
public class PlaylistItem
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid PlaylistId { get; set; }
    public Playlist? Playlist { get; set; }

    public Guid TrackId { get; set; }
    public Track? Track { get; set; }

    public int Position { get; set; }
    public DateTime AddedAt { get; set; } = DateTime.UtcNow;
}

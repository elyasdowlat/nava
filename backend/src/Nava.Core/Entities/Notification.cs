using Nava.Core.Enums;

namespace Nava.Core.Entities;

/// <summary>
/// اعلان کاربر — V2. بخش push notifications.
/// </summary>
public class Notification
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid UserId { get; set; }
    public User? User { get; set; }

    /// <summary>NewRelease | Follow | Social | System</summary>
    public string Type { get; set; } = "System";

    public string Title { get; set; } = string.Empty;
    public string? Body { get; set; }

    /// <summary>دادهٔ اضافی (JSON) — مثلاً { trackId, albumId }</summary>
    public string? Data { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ReadAt { get; set; }

    public bool IsRead => ReadAt != null;
}

namespace Nava.Core.Entities;

/// <summary>
/// پسندیدن یک ترک توسط کاربر.
/// </summary>
public class Like
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid UserId { get; set; }
    public User? User { get; set; }

    public Guid TrackId { get; set; }
    public Track? Track { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

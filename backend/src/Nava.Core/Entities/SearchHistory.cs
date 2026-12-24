namespace Nava.Core.Entities;

/// <summary>
/// تاریخچهٔ جستجوی کاربر.
/// </summary>
public class SearchHistory
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid UserId { get; set; }
    public User? User { get; set; }

    public string Query { get; set; } = string.Empty;
    public DateTime SearchedAt { get; set; } = DateTime.UtcNow;
}

using Nava.Core.Enums;

namespace Nava.Core.Entities;

/// <summary>
/// دنبال‌کردن هنرمند، پلی‌لیست یا کاربر توسط کاربر.
/// </summary>
public class Follow
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid UserId { get; set; }
    public User? User { get; set; }

    public FollowTargetType TargetType { get; set; }
    public Guid TargetId { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

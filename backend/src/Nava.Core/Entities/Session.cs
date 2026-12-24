namespace Nava.Core.Entities;

/// <summary>
/// نشست کاربر — توکن refresh هش‌شده. بخش ۹.۵ سند MVP-SPEC.
/// </summary>
public class Session
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid UserId { get; set; }
    public User? User { get; set; }

    /// <summary>هش refresh token (با SHA256). هرگز خود توکن ذخیره نمی‌شود.</summary>
    public string RefreshTokenHash { get; set; } = string.Empty;

    public string? DeviceInfo { get; set; }
    public string? IpAddress { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime ExpiresAt { get; set; }
    public DateTime? RevokedAt { get; set; }

    public bool IsRevoked => RevokedAt != null;
}

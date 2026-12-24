using Nava.Core.Enums;

namespace Nava.Core.Entities;

/// <summary>
/// کاربر نوا. شامل احراز هویت با موبایل (پیشفرض) یا ایمیل.
/// بخش ۹.۵ سند MVP-SPEC.
/// </summary>
public class User
{
    public Guid Id { get; set; } = Guid.NewGuid();

    /// <summary>شماره موبایل ایرانی با فرمت 09xxxxxxxxx (یا null اگر فقط ایمیل).</summary>
    public string? PhoneNumber { get; set; }

    /// <summary>ایمیل (یا null اگر فقط موبایل).</summary>
    public string? Email { get; set; }

    public string Username { get; set; } = string.Empty;

    /// <summary>هش رمز عبور (با BCrypt). null برای کاربرانی که فقط با OTP وارد می‌شوند.</summary>
    public string? PasswordHash { get; set; }

    public UserRole Role { get; set; } = UserRole.User;

    /// <summary>سطح اشتراک: Free یا Premium. Premium برای دانلود آفلاین.</summary>
    public SubscriptionTier SubscriptionTier { get; set; } = SubscriptionTier.Free;

    /// <summary>تاریخ انقضای اشتراک Premium (null = نامحدود یا Free).</summary>
    public DateTime? SubscriptionExpiresAt { get; set; }

    /// <summary>fa یا en.</summary>
    public string Locale { get; set; } = "fa";

    /// <summary>dark یا light. پیشفرض dark طبق تصمیم #۱۱.</summary>
    public string Theme { get; set; } = "dark";

    public string? DisplayName { get; set; }
    public string? AvatarUrl { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }

    /// <summary>تاریخ آخرین ورود.</summary>
    public DateTime? LastLoginAt { get; set; }

    public bool IsActive { get; set; } = true;

    // Navigation
    public ICollection<Playlist> Playlists { get; set; } = new List<Playlist>();
    public ICollection<Like> Likes { get; set; } = new List<Like>();
    public ICollection<Play> Plays { get; set; } = new List<Play>();
    public ICollection<Session> Sessions { get; set; } = new List<Session>();
}

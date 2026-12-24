namespace Nava.Core.Entities;

/// <summary>
/// تبلیغ — صوتی یا تصویری. بخش F-13 سند MVP-SPEC.
/// </summary>
public class Ad
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public string Title { get; set; } = string.Empty;
    public string SponsorName { get; set; } = string.Empty;

    /// <summary>Audio | Video</summary>
    public string Type { get; set; } = "Audio";

    /// <summary>URL فایل صوتی تبلیغ.</summary>
    public string? AudioUrl { get; set; }

    /// <summary>URL تصویر تبلیغ ( برای موبایل).</summary>
    public string? ImageUrl { get; set; }

    /// <summary>مدت زمان تبلیغ بر حسب میلی‌ثانیه (۱۵ تا ۳۰ ثانیه).</summary>
    public long DurationMs { get; set; } = 15_000;

    /// <summary>کشور هدف (null = همه).</summary>
    public string? TargetCountry { get; set; }

    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Navigation
    public ICollection<AdImpression> Impressions { get; set; } = new List<AdImpression>();
}

/// <summary>
/// ثبت نمایش تبلیغ به کاربر. بخش ۹.۵ سند MVP-SPEC.
/// </summary>
public class AdImpression
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid? UserId { get; set; }
    public User? User { get; set; }

    public Guid AdId { get; set; }
    public Ad? Ad { get; set; }

    public DateTime PlayedAt { get; set; } = DateTime.UtcNow;

    /// <summary>آیا تبلیغ تا انتها پخش شد؟</summary>
    public bool Completed { get; set; } = true;
}

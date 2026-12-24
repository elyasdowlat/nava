namespace Nava.Core.Configuration;

/// <summary>
/// تنظیمات برندینگ محصول. نام نمایشی محصول از این کلاس خوانده می‌شود
/// و در UI نباید به‌صورت hardcoded استفاده شود. بخش ۹.۹ سند MVP-SPEC.
/// </summary>
public class AppOptions
{
    public const string SectionName = "App";

    /// <summary>نام لاتین محصول (برای locale=en).</summary>
    public string Name { get; set; } = "Nava";

    /// <summary>نام محلی‌سازی‌شده (برای locale=fa).</summary>
    public string LocalizedName { get; set; } = "نوا";

    public string Tagline { get; set; } = string.Empty;
    public string SupportEmail { get; set; } = string.Empty;
    public string WebsiteUrl { get; set; } = string.Empty;
}

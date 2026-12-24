using System.ComponentModel.DataAnnotations;

namespace Nava.Core.Configuration;

/// <summary>
/// تنظیمات JWT. بخش ۹.۲ سند MVP-SPEC.
/// </summary>
public class JwtOptions
{
    public const string SectionName = "Jwt";

    public string Issuer { get; set; } = "Nava";
    public string Audience { get; set; } = "Nava";

    [Range(1, 1440)]
    public int AccessTokenMinutes { get; set; } = 15;

    [Range(1, 365)]
    public int RefreshTokenDays { get; set; } = 30;

    /// <summary>کلید امضای توکن (حداقل ۳۲ کاراکتر). در Production از env vars.</summary>
    public string SigningKey { get; set; } = string.Empty;
}

using Nava.Core.Enums;

namespace Nava.Core.Entities;

/// <summary>
/// فایل صوتی ترک در کیفیت‌های مختلف. بخش ۹.۵ سند MVP-SPEC.
/// </summary>
public class AudioFile
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid TrackId { get; set; }
    public Track? Track { get; set; }

    public AudioQuality Quality { get; set; } = AudioQuality.Standard;

    /// <summary>URL فایل صوتی یا manifest HLS.</summary>
    public string ManifestUrl { get; set; } = string.Empty;

    public string Codec { get; set; } = "aac";
    public int BitrateKbps { get; set; } = 128;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

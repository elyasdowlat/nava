namespace Nava.Core.Enums;

/// <summary>
/// کیفیت فایل صوتی. بخش ۹.۵ سند MVP-SPEC.
/// </summary>
public enum AudioQuality
{
    Preview = 0,    // 30 ثانیه، bitrate پایین
    Standard = 1,   // 128 kbps
    High = 2,       // 256 kbps
    Lossless = 3    // FLAC (V2)
}

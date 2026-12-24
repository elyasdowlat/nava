using System.Security.Cryptography;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;
using Nava.Core.Configuration;

namespace Nava.Services.Auth;

/// <summary>
/// تولید و ذخیرهٔ کد OTP. بخش ۹.۸ سند MVP-SPEC.
/// در MVP از IMemoryCache استفاده می‌شود؛ در V2 می‌توان به Redis منتقل کرد.
/// </summary>
public interface IOtpService
{
    string GenerateAndStore(string phoneNumber);
    bool Verify(string phoneNumber, string code);
}

public class OtpService : IOtpService
{
    private readonly IMemoryCache _cache;
    private readonly SmsOptions _options;

    public OtpService(IMemoryCache cache, IOptions<SmsOptions> options)
    {
        _cache = cache;
        _options = options.Value;
    }

    public string GenerateAndStore(string phoneNumber)
    {
        // تولید کد تصادفی به طول OtpLength (پیشفرض ۶ رقم)
        var length = Math.Clamp(_options.OtpLength, 4, 8);
        var digits = new char[length];
        for (var i = 0; i < length; i++)
        {
            digits[i] = (char)('0' + RandomNumberGenerator.GetInt32(10));
        }
        var code = new string(digits);

        var ttl = TimeSpan.FromSeconds(_options.OtpTtlSeconds);
        var key = CacheKey(phoneNumber);

        // شامل تعداد تلاش‌های ناموفق برای محدودسازی
        var entry = new OtpEntry(code, 0);
        _cache.Set(key, entry, ttl);

        return code;
    }

    public bool Verify(string phoneNumber, string code)
    {
        var key = CacheKey(phoneNumber);
        if (!_cache.TryGetValue<OtpEntry>(key, out var entry) || entry is null)
        {
            return false;
        }

        // محدودسازی تلاش‌های ناموفق
        if (entry.Attempts >= 5)
        {
            _cache.Remove(key);
            return false;
        }

        if (!ConstantTimeEquals(entry.Code, code))
        {
            // افزایش شمارندهٔ تلاش
            entry = entry with { Attempts = entry.Attempts + 1 };
            _cache.Set(key, entry, TimeSpan.FromSeconds(_options.OtpTtlSeconds));
            return false;
        }

        // موفق — حذف کد
        _cache.Remove(key);
        return true;
    }

    private static string CacheKey(string phoneNumber) => $"otp:{phoneNumber}";

    private static bool ConstantTimeEquals(string a, string b)
    {
        if (a.Length != b.Length) return false;
        var diff = 0;
        for (var i = 0; i < a.Length; i++)
        {
            diff |= a[i] ^ b[i];
        }
        return diff == 0;
    }

    private sealed record OtpEntry(string Code, int Attempts);
}

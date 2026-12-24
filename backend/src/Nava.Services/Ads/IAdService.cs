using Microsoft.EntityFrameworkCore;
using Nava.Core.Entities;
using Nava.Data;

namespace Nava.Services.Ads;

/// <summary>
/// منطق تبلیغات — انتخاب تبلیغ بعدی و ثبت impression.
/// کاربران Premium تبلیغ نمی‌بینند (null برمی‌گرداند).
/// بخش F-13 سند MVP-SPEC.
/// </summary>
public interface IAdService
{
    /// <summary>
    /// تبلیغ بعدی را برمی‌گرداند.
    /// اگر کاربر Premium باشد یا تبلیغ فعالی موجود نباشد، null برمی‌گرداند.
    /// </summary>
    Task<AdDto?> GetNextAdAsync(Guid? userId, bool isPremium, CancellationToken ct = default);

    /// <summary>ثبت نمایش تبلیغ.</summary>
    Task RecordImpressionAsync(Guid? userId, Guid adId, bool completed, CancellationToken ct = default);
}

public class AdService : IAdService
{
    private readonly NavaDbContext _db;

    public AdService(NavaDbContext db)
    {
        _db = db;
    }

    public async Task<AdDto?> GetNextAdAsync(Guid? userId, bool isPremium, CancellationToken ct = default)
    {
        // Premium users: no ads
        if (isPremium) return null;

        // دریافت تبلیغ‌های فعال
        var activeAds = await _db.Ads
            .Where(a => a.IsActive)
            .ToListAsync(ct);

        if (activeAds.Count == 0) return null;

        // انتخاب تصادفی (در V2: بر اساس targeting و frequency capping)
        var rng = new Random();
        var ad = activeAds[rng.Next(activeAds.Count)];

        return AdDto.From(ad);
    }

    public async Task RecordImpressionAsync(Guid? userId, Guid adId, bool completed, CancellationToken ct = default)
    {
        var adExists = await _db.Ads.AnyAsync(a => a.Id == adId, ct);
        if (!adExists) return;

        _db.AdImpressions.Add(new AdImpression
        {
            UserId = userId,
            AdId = adId,
            PlayedAt = DateTime.UtcNow,
            Completed = completed
        });

        await _db.SaveChangesAsync(ct);
    }
}

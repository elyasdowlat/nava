using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nava.Api.Auth;
using Nava.Services.Ads;

namespace Nava.Api.Controllers;

/// <summary>
/// تبلیغات — دریافت تبلیغ بعدی و ثبت impression.
/// کاربران Premium تبلیغ نمی‌بینند (null برمی‌گرداند).
/// بخش F-13 سند MVP-SPEC.
/// </summary>
[ApiController]
[Route("ads")]
public class AdsController : ControllerBase
{
    private readonly IAdService _ads;
    private readonly ICurrentUser _user;

    public AdsController(IAdService ads, ICurrentUser user)
    {
        _ads = ads;
        _user = user;
    }

    /// <summary>
    /// تبلیغ بعدی را برمی‌گرداند.
    /// Premium: null (تبلیغ ندارد).
    /// Free/Guest: تبلیغ تصادفی.
    /// </summary>
    [HttpGet("next")]
    public async Task<IActionResult> GetNext(CancellationToken ct)
    {
        var userId = _user.UserId;
        var isPremium = _user.IsPremium;

        var ad = await _ads.GetNextAdAsync(userId, isPremium, ct);

        if (ad is null)
            return Ok(new { ad = (object?)null, hasAd = false });

        return Ok(new { ad, hasAd = true });
    }

    /// <summary>ثبت نمایش تبلیغ.</summary>
    [HttpPost("impressions")]
    public async Task<IActionResult> RecordImpression([FromBody] RecordImpressionRequest req, CancellationToken ct)
    {
        var userId = _user.UserId;
        await _ads.RecordImpressionAsync(userId, req.AdId, req.Completed, ct);
        return Ok(new { message = "ثبت شد." });
    }
}

public record RecordImpressionRequest(Guid AdId, bool Completed = true);

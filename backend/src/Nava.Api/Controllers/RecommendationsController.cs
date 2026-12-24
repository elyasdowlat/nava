using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nava.Api.Auth;
using Nava.Services.Recommendations;

namespace Nava.Api.Controllers;

/// <summary>
/// توصیه‌گر شخصی‌سازی‌شده — V2.
/// ترک‌ها و آلبوم‌های پیشنهادی بر اساس سلیقهٔ کاربر.
/// </summary>
[ApiController]
[Route("recommendations")]
[Authorize]
public class RecommendationsController : ControllerBase
{
    private readonly IRecommendationService _recs;
    private readonly ICurrentUser _user;

    public RecommendationsController(IRecommendationService recs, ICurrentUser user)
    {
        _recs = recs;
        _user = user;
    }

    [HttpGet]
    public async Task<IActionResult> GetRecommendations([FromQuery] int limit = 10, CancellationToken ct = default)
    {
        var recs = await _recs.GetRecommendationsAsync(_user.UserId!.Value, limit, ct);
        return Ok(recs);
    }
}

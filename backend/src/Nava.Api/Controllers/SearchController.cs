using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nava.Api.Auth;
using Nava.Services.Search;

namespace Nava.Api.Controllers;

/// <summary>
/// جستجو، autocomplete، تاریخچه و trending.
/// بخش F-03 سند MVP-SPEC.
/// </summary>
[ApiController]
[Route("search")]
public class SearchController : ControllerBase
{
    private readonly ISearchService _search;
    private readonly ICurrentUser _user;

    public SearchController(ISearchService search, ICurrentUser user)
    {
        _search = search;
        _user = user;
    }

    /// <summary>جستجوی کامل در tracks، albums و artists.</summary>
    [HttpGet]
    public async Task<IActionResult> Search([FromQuery] string q, [FromQuery] int page = 1, [FromQuery] int pageSize = 20, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(q))
            return Ok(SearchResults.Empty);

        var results = await _search.SearchAsync(q, page, pageSize, ct);

        // ذخیره در تاریخچه (فقط کاربران وارد‌شده)
        if (_user.UserId is Guid userId)
        {
            await _search.SaveSearchHistoryAsync(userId, q, ct);
        }

        return Ok(results);
    }

    /// <summary>Autocomplete — پیشنهادهای سریع برای تایپ.</summary>
    [HttpGet("suggest")]
    public async Task<IActionResult> Suggest([FromQuery] string q, [FromQuery] int limit = 8, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(q) || q.Length < 2)
            return Ok(new List<SearchSuggestion>());

        var suggestions = await _search.SuggestAsync(q, limit, ct);
        return Ok(suggestions);
    }

    /// <summary>تاریخچهٔ جستجوی کاربر (نیازمند احراز هویت).</summary>
    [HttpGet("history")]
    [Authorize]
    public async Task<IActionResult> GetHistory([FromQuery] int limit = 10, CancellationToken ct = default)
    {
        var history = await _search.GetSearchHistoryAsync(_user.UserId!.Value, limit, ct);
        return Ok(history);
    }

    /// <summary>پاک کردن تاریخچهٔ جستجو.</summary>
    [HttpDelete("history")]
    [Authorize]
    public async Task<IActionResult> ClearHistory(CancellationToken ct)
    {
        await _search.ClearSearchHistoryAsync(_user.UserId!.Value, ct);
        return Ok(new { message = "تاریخچه پاک شد." });
    }

    /// <summary>ترندها — محبوب‌ترین tracks بر اساس playCount.</summary>
    [HttpGet("trending")]
    public async Task<IActionResult> Trending([FromQuery] int limit = 20, CancellationToken ct = default)
    {
        var trending = await _search.GetTrendingAsync(limit, ct);
        return Ok(trending);
    }
}

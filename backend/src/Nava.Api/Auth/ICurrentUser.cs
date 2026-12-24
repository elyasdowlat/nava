using System.Security.Claims;

namespace Nava.Api.Auth;

/// <summary>
/// دسترسی به شناسه و نقش کاربر جاری از Claims توکن JWT.
/// </summary>
public interface ICurrentUser
{
    Guid? UserId { get; }
    string? Username { get; }
    bool IsAuthenticated { get; }
    bool IsAdmin { get; }
    bool IsPremium { get; }
    string? Locale { get; }
}

public class CurrentUser : ICurrentUser
{
    private readonly HttpContext? _ctx;

    public CurrentUser(IHttpContextAccessor accessor)
    {
        _ctx = accessor.HttpContext;
    }

    public Guid? UserId
    {
        get
        {
            var id = _ctx?.User?.FindFirstValue(ClaimTypes.NameIdentifier);
            return Guid.TryParse(id, out var guid) ? guid : null;
        }
    }

    public string? Username => _ctx?.User?.FindFirstValue(ClaimTypes.Name);
    public bool IsAuthenticated => _ctx?.User?.Identity?.IsAuthenticated ?? false;
    public bool IsAdmin => _ctx?.User?.IsInRole("Admin") ?? false;
    public bool IsPremium => _ctx?.User?.HasClaim("subscription", "Premium") ?? false;
    public string? Locale => _ctx?.User?.FindFirst("locale")?.Value;
}

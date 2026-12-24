using Nava.Core.Entities;

namespace Nava.Services.Auth;

// --- Request DTOs ---

public record RegisterByPhoneRequest(string PhoneNumber, string? Username, string? DisplayName);
public record RegisterByEmailRequest(string Email, string Password, string? Username, string? DisplayName);
public record VerifyOtpRequest(string PhoneNumber, string Code);
public record LoginByPhoneRequest(string PhoneNumber);
public record LoginByEmailRequest(string Email, string Password);
public record RefreshRequest(string AccessToken, string RefreshToken);
public record LogoutRequest(string RefreshToken);

// --- Response DTOs ---

public record AuthResponse(
    string AccessToken,
    DateTime ExpiresAt,
    string RefreshToken,
    UserDto User);

public record UserDto(
    Guid Id,
    string Username,
    string? DisplayName,
    string? Email,
    string? PhoneNumber,
    string Locale,
    string Theme,
    string Role,
    string SubscriptionTier,
    DateTime? SubscriptionExpiresAt,
    bool IsPremium,
    string? AvatarUrl)
{
    public static UserDto From(User u) => new(
        u.Id, u.Username, u.DisplayName, u.Email, u.PhoneNumber,
        u.Locale, u.Theme, u.Role.ToString(),
        u.SubscriptionTier.ToString(),
        u.SubscriptionExpiresAt,
        u.SubscriptionTier == Nava.Core.Enums.SubscriptionTier.Premium &&
        (u.SubscriptionExpiresAt == null || u.SubscriptionExpiresAt > DateTime.UtcNow),
        u.AvatarUrl);
}

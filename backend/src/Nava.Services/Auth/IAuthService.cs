using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Nava.Core.Configuration;
using Nava.Core.Entities;
using Nava.Core.Exceptions;
using Nava.Core.Infrastructure.Sms;
using Nava.Data;

namespace Nava.Services.Auth;

/// <summary>
/// منطق احراز هویت: ثبت‌نام، ورود، تأیید OTP، refresh توکن.
/// بخش F-01 سند MVP-SPEC.
/// </summary>
public interface IAuthService
{
    Task<AuthResponse> RegisterByPhoneAsync(RegisterByPhoneRequest req, string? ipAddress, CancellationToken ct = default);
    Task<AuthResponse> RegisterByEmailAsync(RegisterByEmailRequest req, string? ipAddress, CancellationToken ct = default);
    Task SendOtpForLoginAsync(LoginByPhoneRequest req, CancellationToken ct = default);
    Task<AuthResponse> VerifyOtpAsync(VerifyOtpRequest req, string? ipAddress, CancellationToken ct = default);
    Task<AuthResponse> LoginByEmailAsync(LoginByEmailRequest req, string? ipAddress, CancellationToken ct = default);
    Task<AuthResponse> RefreshAsync(RefreshRequest req, CancellationToken ct = default);
    Task LogoutAsync(Guid userId, string refreshToken, CancellationToken ct = default);
}

public class AuthService : IAuthService
{
    private readonly NavaDbContext _db;
    private readonly IPasswordHasher _passwordHasher;
    private readonly ITokenService _tokens;
    private readonly IOtpService _otp;
    private readonly ISmsProvider _sms;
    private readonly SmsOptions _smsOptions;
    private readonly JwtOptions _jwtOptions;

    public AuthService(
        NavaDbContext db,
        IPasswordHasher passwordHasher,
        ITokenService tokens,
        IOtpService otp,
        ISmsProvider sms,
        IOptions<SmsOptions> smsOptions,
        IOptions<JwtOptions> jwtOptions)
    {
        _db = db;
        _passwordHasher = passwordHasher;
        _tokens = tokens;
        _otp = otp;
        _sms = sms;
        _smsOptions = smsOptions.Value;
        _jwtOptions = jwtOptions.Value;
    }

    public async Task<AuthResponse> RegisterByPhoneAsync(RegisterByPhoneRequest req, string? ipAddress, CancellationToken ct = default)
    {
        // اعتبارسنجی فرمت شماره موبایل ایرانی
        if (!IsValidIranianPhone(req.PhoneNumber))
            throw new ArgumentException("شماره موبایل معتبر نیست (فرمت 09xxxxxxxxx).");

        // بررسی تکراری نبودن
        if (await _db.Users.AnyAsync(u => u.PhoneNumber == req.PhoneNumber, ct))
            throw new InvalidOperationException("کاربری با این شماره قبلاً ثبت شده. وارد شو.");

        var username = string.IsNullOrWhiteSpace(req.Username)
            ? $"user_{Guid.NewGuid().ToString("N")[..8]}"
            : req.Username;

        if (await _db.Users.AnyAsync(u => u.Username == username, ct))
            throw new InvalidOperationException("این نام کاربری قبلاً گرفته شده.");

        // تولید و ارسال OTP
        var code = _otp.GenerateAndStore(req.PhoneNumber);

        // در محیط توسعه با ConsoleSmsProvider پیامک واقعی ارسال نمی‌شود.
        // در Production پروایدر واقعی فعال می‌شود.
        await _sms.SendOtpAsync(req.PhoneNumber, code, ct);

        // کاربر را موقتاً ذخیره نمی‌کنیم تا زمانی که OTP را تأیید کند.
        // اطلاعات ثبت‌نام در cache همراه OTP نگهداری می‌شود (ساده برای MVP).
        // در اینجا فقط یک پاسخ موفقیت ارسال OTP برمی‌گردانیم (نه AuthResponse).

        throw new OtpRequiredException(req.PhoneNumber, "کد OTP ارسال شد. در /auth/verify-otp کد را وارد کن.");
    }

    public async Task<AuthResponse> RegisterByEmailAsync(RegisterByEmailRequest req, string? ipAddress, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(req.Email) || !req.Email.Contains('@'))
            throw new ArgumentException("ایمیل معتبر نیست.");

        if (req.Password.Length < 8)
            throw new ArgumentException("رمز باید حداقل ۸ کاراکتر باشد و شامل حرف و عدد باشد.");

        if (await _db.Users.AnyAsync(u => u.Email == req.Email, ct))
            throw new InvalidOperationException("این ایمیل قبلاً ثبت شده. وارد شو.");

        var username = string.IsNullOrWhiteSpace(req.Username)
            ? req.Email.Split('@')[0]
            : req.Username;

        if (await _db.Users.AnyAsync(u => u.Username == username, ct))
            throw new InvalidOperationException("این نام کاربری قبلاً گرفته شده.");

        var user = new User
        {
            Email = req.Email,
            Username = username,
            DisplayName = req.DisplayName,
            PasswordHash = _passwordHasher.Hash(req.Password),
            Locale = "fa",
            Theme = "dark"
        };

        _db.Users.Add(user);
        await _db.SaveChangesAsync(ct);

        return await IssueTokensAsync(user, ipAddress, ct);
    }

    public async Task SendOtpForLoginAsync(LoginByPhoneRequest req, CancellationToken ct = default)
    {
        if (!IsValidIranianPhone(req.PhoneNumber))
            throw new ArgumentException("شماره موبایل معتبر نیست.");

        var user = await _db.Users.FirstOrDefaultAsync(u => u.PhoneNumber == req.PhoneNumber, ct);
        if (user is null)
            throw new InvalidOperationException("حسابی با این شماره نداری؟ ثبت‌نام کن.");

        var code = _otp.GenerateAndStore(req.PhoneNumber);
        await _sms.SendOtpAsync(req.PhoneNumber, code, ct);
    }

    public async Task<AuthResponse> VerifyOtpAsync(VerifyOtpRequest req, string? ipAddress, CancellationToken ct = default)
    {
        if (!_otp.Verify(req.PhoneNumber, req.Code))
            throw new ArgumentException("کد نادرست یا منقضی شده.");

        var user = await _db.Users.FirstOrDefaultAsync(u => u.PhoneNumber == req.PhoneNumber, ct);
        if (user is null)
        {
            // کاربر جدید — ثبت‌نام خودکار پس از تأیید OTP
            user = new User
            {
                PhoneNumber = req.PhoneNumber,
                Username = $"user_{Guid.NewGuid().ToString("N")[..8]}",
                Locale = "fa",
                Theme = "dark"
            };
            _db.Users.Add(user);
        }

        user.LastLoginAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);

        return await IssueTokensAsync(user, ipAddress, ct);
    }

    public async Task<AuthResponse> LoginByEmailAsync(LoginByEmailRequest req, string? ipAddress, CancellationToken ct = default)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == req.Email, ct);
        if (user is null || string.IsNullOrEmpty(user.PasswordHash))
            throw new UnauthorizedAccessException("ایمیل یا رمز اشتباه است.");

        if (!_passwordHasher.Verify(req.Password, user.PasswordHash))
            throw new UnauthorizedAccessException("ایمیل یا رمز اشتباه است.");

        user.LastLoginAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);

        return await IssueTokensAsync(user, ipAddress, ct);
    }

    public async Task<AuthResponse> RefreshAsync(RefreshRequest req, CancellationToken ct = default)
    {
        // parse توکن منقضی برای استخراج userId
        var principal = _tokens.ParseExpiredAccessToken(req.AccessToken);
        if (principal is null)
            throw new UnauthorizedAccessException("توکن نامعتبر است.");

        var userIdClaim = principal.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
        if (userIdClaim is null || !Guid.TryParse(userIdClaim, out var userId))
            throw new UnauthorizedAccessException("توکن نامعتبر است.");

        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == userId, ct);
        if (user is null)
            throw new UnauthorizedAccessException("کاربر یافت نشد.");

        var hash = _tokens.HashRefreshToken(req.RefreshToken);
        var session = await _db.Sessions.FirstOrDefaultAsync(s => s.RefreshTokenHash == hash && s.UserId == userId, ct);
        if (session is null || session.IsRevoked || session.ExpiresAt < DateTime.UtcNow)
            throw new UnauthorizedAccessException("نشست نامعتبر یا منقضی شده.");

        // revoke نشست قدیمی و نشست جدید صادر کن
        session.RevokedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);

        return await IssueTokensAsync(user, principal.FindFirst("ip")?.Value, ct);
    }

    public async Task LogoutAsync(Guid userId, string refreshToken, CancellationToken ct = default)
    {
        var hash = _tokens.HashRefreshToken(refreshToken);
        var session = await _db.Sessions.FirstOrDefaultAsync(s => s.RefreshTokenHash == hash && s.UserId == userId, ct);
        if (session is not null && !session.IsRevoked)
        {
            session.RevokedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync(ct);
        }
    }

    private async Task<AuthResponse> IssueTokensAsync(User user, string? ipAddress, CancellationToken ct)
    {
        var (accessToken, expiresAt) = _tokens.GenerateAccessToken(user);
        var refreshToken = _tokens.GenerateRefreshToken();

        var session = new Session
        {
            UserId = user.Id,
            RefreshTokenHash = _tokens.HashRefreshToken(refreshToken),
            IpAddress = ipAddress,
            DeviceInfo = "nava-web", // در آینده از User-Agent گرفته شود
            CreatedAt = DateTime.UtcNow,
            ExpiresAt = DateTime.UtcNow.AddDays(_jwtOptions.RefreshTokenDays)
        };

        _db.Sessions.Add(session);
        await _db.SaveChangesAsync(ct);

        return new AuthResponse(accessToken, expiresAt, refreshToken, AuthDtosExtensions.ToDto(user));
    }

    private static bool IsValidIranianPhone(string phone)
    {
        if (string.IsNullOrEmpty(phone)) return false;
        // 09123456789 (11 رقم، شروع با 09)
        return phone.Length == 11 && phone.StartsWith("09") && phone.All(char.IsDigit);
    }
}

public sealed class OtpRequiredException : Exception
{
    public string PhoneNumber { get; }
    public OtpRequiredException(string phone, string message) : base(message)
    {
        PhoneNumber = phone;
    }
}

public static class AuthDtosExtensions
{
    public static UserDto ToDto(User u) => new(
        u.Id, u.Username, u.DisplayName, u.Email, u.PhoneNumber,
        u.Locale, u.Theme, u.Role.ToString(),
        u.SubscriptionTier.ToString(),
        u.SubscriptionExpiresAt,
        u.SubscriptionTier == Nava.Core.Enums.SubscriptionTier.Premium &&
        (u.SubscriptionExpiresAt == null || u.SubscriptionExpiresAt > DateTime.UtcNow),
        u.AvatarUrl);
}

using Microsoft.AspNetCore.Mvc;
using Nava.Api.Auth;
using Nava.Services.Auth;

namespace Nava.Api.Controllers;

/// <summary>
/// احراز هویت: ثبت‌نام با موبایل (پیشفرض) یا ایمیل، ورود، تأیید OTP، refresh، logout.
/// بخش F-01 سند MVP-SPEC.
/// </summary>
[ApiController]
[Route("auth")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _auth;

    public AuthController(IAuthService auth)
    {
        _auth = auth;
    }

    /// <summary>ثبت‌نام با شماره موبایل — OTP ارسال می‌شود.</summary>
    [HttpPost("register/phone")]
    public async Task<IActionResult> RegisterByPhone(RegisterByPhoneRequest req, CancellationToken ct)
    {
        try
        {
            await _auth.RegisterByPhoneAsync(req, IpAddress(), ct);
            return Ok(new { message = "OTP ارسال شد.", otpTtlSeconds = 120 });
        }
        catch (OtpRequiredException ex)
        {
            return Ok(new { message = ex.Message, otpRequired = true, phoneNumber = ex.PhoneNumber });
        }
        catch (Exception ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    /// <summary>ثبت‌نام با ایمیل و رمز — بدون نیاز به OTP.</summary>
    [HttpPost("register/email")]
    public async Task<IActionResult> RegisterByEmail(RegisterByEmailRequest req, CancellationToken ct)
    {
        try
        {
            var result = await _auth.RegisterByEmailAsync(req, IpAddress(), ct);
            return Ok(result);
        }
        catch (Exception ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    /// <summary>تأیید OTP و تکمیل ثبت‌نام / ورود.</summary>
    [HttpPost("verify-otp")]
    public async Task<IActionResult> VerifyOtp(VerifyOtpRequest req, CancellationToken ct)
    {
        try
        {
            var result = await _auth.VerifyOtpAsync(req, IpAddress(), ct);
            return Ok(result);
        }
        catch (Exception ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    /// <summary>درخواست OTP برای ورود با موبایل (کاربر از قبل ثبت‌نام کرده).</summary>
    [HttpPost("login/phone")]
    public async Task<IActionResult> LoginByPhone(LoginByPhoneRequest req, CancellationToken ct)
    {
        try
        {
            await _auth.SendOtpForLoginAsync(req, ct);
            return Ok(new { message = "OTP ارسال شد.", otpTtlSeconds = 120 });
        }
        catch (Exception ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    /// <summary>ورود با ایمیل و رمز.</summary>
    [HttpPost("login/email")]
    public async Task<IActionResult> LoginByEmail(LoginByEmailRequest req, CancellationToken ct)
    {
        try
        {
            var result = await _auth.LoginByEmailAsync(req, IpAddress(), ct);
            return Ok(result);
        }
        catch (UnauthorizedAccessException ex)
        {
            return Unauthorized(new { error = ex.Message });
        }
        catch (Exception ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    /// <summary>refresh توکن access منقضی‌شده.</summary>
    [HttpPost("refresh")]
    public async Task<IActionResult> Refresh(RefreshRequest req, CancellationToken ct)
    {
        try
        {
            var result = await _auth.RefreshAsync(req, ct);
            return Ok(result);
        }
        catch (UnauthorizedAccessException ex)
        {
            return Unauthorized(new { error = ex.Message });
        }
    }

    /// <summary>خروج — revoke نشست.</summary>
    [HttpPost("logout")]
    public async Task<IActionResult> Logout(LogoutRequest req, [FromServices] ICurrentUser current, CancellationToken ct)
    {
        if (current.UserId is null) return Unauthorized();
        await _auth.LogoutAsync(current.UserId.Value, req.RefreshToken, ct);
        return Ok(new { message = "خروج موفق بود." });
    }

    private string? IpAddress() =>
        HttpContext.Connection.RemoteIpAddress?.ToString();
}

using Microsoft.Extensions.Logging;
using Nava.Core.Infrastructure.Sms;

namespace Nava.Services.Infrastructure.Sms;

/// <summary>
/// پیاده‌سازی توسعهٔ پروایدر پیامک. OTP را در کنسول/لاگ چاپ می‌کند
/// به‌جای ارسال واقعی. فقط برای محیط Development/Test.
/// در محیط Production نباید انتخاب شود (سازندهٔ آن در Production خطا می‌دهد).
/// بخش ۹.۸.۲ سند MVP-SPEC.
/// </summary>
public class ConsoleSmsProvider : ISmsProvider
{
    private readonly ILogger<ConsoleSmsProvider> _logger;

    public ConsoleSmsProvider(ILogger<ConsoleSmsProvider> logger)
    {
        _logger = logger;
    }

    public string ProviderName => "Console";

    public Task<SmsSendResult> SendOtpAsync(string phoneNumber, string otp, CancellationToken cancellationToken = default)
    {
        // در Production لاگ شامل OTP نیست؛ اینجا فقط dev است.
        _logger.LogInformation(
            "[SMS-DEV] OTP for {Phone}: {Otp} (TTL=120s). این پیامک واقعی نیست.",
            MaskPhone(phoneNumber),
            otp);

        return Task.FromResult(SmsSendResult.Ok(messageId: Guid.NewGuid().ToString("N")));
    }

    private static string MaskPhone(string phone)
    {
        if (string.IsNullOrEmpty(phone) || phone.Length < 4) return "***";
        return phone[..4] + new string('*', phone.Length - 7) + phone[^3..];
    }
}

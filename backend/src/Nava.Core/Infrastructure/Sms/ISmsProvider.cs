namespace Nava.Core.Infrastructure.Sms;

/// <summary>
/// انتزاع پروایدر پیامک. تمام ارسال OTP از طریق این رابط انجام می‌شود.
/// انتخاب پیاده‌سازی نهایی (Console/Kavenegar/MeliPayamak/...) از طریق
/// <c>SmsProviderFactory</c> و پیکربندی <c>Sms:Provider</c> انجام می‌شود.
/// بخش ۹.۸ سند MVP-SPEC.
/// </summary>
public interface ISmsProvider
{
    /// <summary>نام پروایدر فعال (برای لاگ و observability).</summary>
    string ProviderName { get; }

    /// <summary>ارسال کد یک‌بارمصرف به شماره موبایل.</summary>
    /// <param name="phoneNumber">شماره موبایل ایرانی با فرمت 09xxxxxxxxx.</param>
    /// <param name="otp">کد یک‌بارمصرف.</param>
    /// <param name="cancellationToken">توکن لغو.</param>
    Task<SmsSendResult> SendOtpAsync(string phoneNumber, string otp, CancellationToken cancellationToken = default);
}

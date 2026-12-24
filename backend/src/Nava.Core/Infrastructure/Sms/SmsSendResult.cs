namespace Nava.Core.Infrastructure.Sms;

/// <summary>
/// نتیجهٔ ارسال پیامک. بخش ۹.۸.۱ سند MVP-SPEC.
/// </summary>
public record SmsSendResult
{
    public bool Success { get; init; }
    public string? ProviderMessageId { get; init; }
    public string? ErrorCode { get; init; }
    public string? ErrorMessage { get; init; }

    public static SmsSendResult Ok(string? messageId = null) => new()
    {
        Success = true,
        ProviderMessageId = messageId
    };

    public static SmsSendResult Fail(string code, string message) => new()
    {
        Success = false,
        ErrorCode = code,
        ErrorMessage = message
    };
}

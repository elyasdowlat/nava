namespace Nava.Core.Exceptions;

/// <summary>
/// در صورت شکست نهایی ارسال OTP پس از retryها و fallback.
/// بخش ۹.۸.۵ سند MVP-SPEC.
/// </summary>
public class SmsDeliveryFailedException : Exception
{
    public string PhoneNumber { get; }

    public SmsDeliveryFailedException(string phoneNumber, string message)
        : base(message)
    {
        PhoneNumber = phoneNumber;
    }

    public SmsDeliveryFailedException(string phoneNumber, string message, Exception inner)
        : base(message, inner)
    {
        PhoneNumber = phoneNumber;
    }
}

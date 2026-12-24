using System.ComponentModel.DataAnnotations;

namespace Nava.Core.Configuration;

/// <summary>
/// تنظیمات پروایدر پیامک. انتخاب پروایدر نهایی در زمان اجرا از طریق
/// خصوصیت <see cref="Provider"/> تعیین می‌شود. بخش ۹.۸ سند MVP-SPEC.
/// </summary>
public class SmsOptions
{
    public const string SectionName = "Sms";

    /// <summary>Console | Kavenegar | MeliPayamak | Faraz | SmsIr</summary>
    public string Provider { get; set; } = "Console";

    public string From { get; set; } = string.Empty;

    [Range(30, 600)]
    public int OtpTtlSeconds { get; set; } = 120;

    [Range(4, 8)]
    public int OtpLength { get; set; } = 6;

    [Range(0, 10)]
    public int MaxSendRetries { get; set; } = 3;

    public int[] RetryBackoffSeconds { get; set; } = { 1, 2, 4 };

    public bool FallbackToEmail { get; set; } = true;

    public SmsProvidersOptions Providers { get; set; } = new();
}

public class SmsProvidersOptions
{
    public KavenegarOptions? Kavenegar { get; set; }
    public MeliPayamakOptions? MeliPayamak { get; set; }
    public FarazOptions? Faraz { get; set; }
    public SmsIrOptions? SmsIr { get; set; }
}

public class KavenegarOptions
{
    public string ApiKey { get; set; } = string.Empty;
    public string Sender { get; set; } = string.Empty;
}

public class MeliPayamakOptions
{
    public string Username { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    public string From { get; set; } = string.Empty;
}

public class FarazOptions
{
    public string ApiKey { get; set; } = string.Empty;
    public string From { get; set; } = string.Empty;
}

public class SmsIrOptions
{
    public string ApiKey { get; set; } = string.Empty;
    public string SecretKey { get; set; } = string.Empty;
    public string LineNumber { get; set; } = string.Empty;
}

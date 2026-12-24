using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Nava.Core.Configuration;
using Nava.Core.Infrastructure.Sms;
using Nava.Services.Infrastructure.Sms;

namespace Nava.Services.Infrastructure.Sms;

/// <summary>
/// Factory + Strategy برای انتخاب پروایدر پیامک در زمان اجرا.
/// بخش ۹.۸.۴ سند MVP-SPEC.
/// </summary>
public static class SmsProviderRegistrar
{
    public static IServiceCollection AddSmsProvider(this IServiceCollection services, IHostEnvironment environment)
    {
        services.AddSingleton<ISmsProvider>(sp =>
        {
            var options = sp.GetRequiredService<IOptions<SmsOptions>>().Value;
            var logger = sp.GetRequiredService<ILogger<ConsoleSmsProvider>>();

            var provider = (options.Provider ?? "Console").Trim();

            // در Production، Console مجاز نیست.
            if (environment.IsProduction() && provider.Equals("Console", StringComparison.OrdinalIgnoreCase))
            {
                throw new InvalidOperationException(
                    "Sms:Provider=Console در محیط Production مجاز نیست. " +
                    "یکی از Kavenegar/MeliPayamak/Faraz/SmsIr را در پیکربندی تنظیم کنید.");
            }

            return provider.ToLowerInvariant() switch
            {
                "console"      => new ConsoleSmsProvider(logger),
                "kavenegar"    => throw new NotImplementedException("KavenegarSmsProvider هنوز پیاده‌سازی نشده است (placeholder)."),
                "melipayamak"  => throw new NotImplementedException("MeliPayamakSmsProvider هنوز پیاده‌سازی نشده است (placeholder)."),
                "faraz"        => throw new NotImplementedException("FarazSmsProvider هنوز پیاده‌سازی نشده است (placeholder)."),
                "smsir"        => throw new NotImplementedException("SmsIrSmsProvider هنوز پیاده‌سازی نشده است (placeholder)."),
                _ => throw new InvalidOperationException(
                    $"Sms:Provider='{provider}' نامعتبر است. مقادیر مجاز: Console, Kavenegar, MeliPayamak, Faraz, SmsIr.")
            };
        });

        return services;
    }
}

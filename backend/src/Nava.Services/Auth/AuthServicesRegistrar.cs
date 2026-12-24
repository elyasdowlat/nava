using Microsoft.Extensions.DependencyInjection;
using Nava.Services.Auth;

namespace Nava.Services.Auth;

/// <summary>
/// ثبت سرویس‌های احراز هویت در DI. بخش F-01 سند MVP-SPEC.
/// </summary>
public static class AuthServicesRegistrar
{
    public static IServiceCollection AddAuthServices(this IServiceCollection services)
    {
        services.AddSingleton<IPasswordHasher, PasswordHasher>();
        services.AddSingleton<ITokenService, TokenService>();
        services.AddSingleton<IOtpService, OtpService>();
        services.AddScoped<IAuthService, AuthService>();
        // IMemoryCache به‌صورت توکارو در ASP.NET Core موجود است.
        return services;
    }
}

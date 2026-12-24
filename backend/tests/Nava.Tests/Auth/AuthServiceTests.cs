using FluentAssertions;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Nava.Core.Configuration;
using Nava.Core.Infrastructure.Sms;
using Nava.Services.Auth;
using Nava.Services.Infrastructure.Sms;
using Nava.Tests.Helpers;
using Xunit;

namespace Nava.Tests.Auth;

/// <summary>
/// تست‌های AuthService. بخش F-01 سند MVP-SPEC.
/// </summary>
public class AuthServiceTests : SqliteTestBase
{
    private static IOptions<JwtOptions> TestJwtOptions() =>
        Options.Create(new JwtOptions
        {
            Issuer = "Nava-Test",
            Audience = "Nava-Test",
            AccessTokenMinutes = 15,
            RefreshTokenDays = 30,
            SigningKey = "TEST_KEY_AT_LEAST_32_CHARACTERS_LONG_FOR_TESTS_2026"
        });

    private static IOptions<SmsOptions> TestSmsOptions() =>
        Options.Create(new SmsOptions
        {
            Provider = "Console",
            OtpTtlSeconds = 120,
            OtpLength = 6,
            MaxSendRetries = 3
        });

    private AuthService CreateService()
    {
        var passwordHasher = new PasswordHasher();
        var tokenService = new TokenService(TestJwtOptions());
        var cache = new MemoryCache(new MemoryCacheOptions());
        var otp = new OtpService(cache, TestSmsOptions());
        var logger = NullLogger<ConsoleSmsProvider>.Instance;
        var sms = new ConsoleSmsProvider(logger);

        return new AuthService(Db, passwordHasher, tokenService, otp, sms, TestSmsOptions(), TestJwtOptions());
    }

    [Fact]
    public async Task RegisterByEmailAsync_creates_user_and_returns_tokens()
    {
        var svc = CreateService();
        var req = new RegisterByEmailRequest(
            Email: "test@example.com",
            Password: "TestPass123",
            Username: "testuser",
            DisplayName: "Test User");

        var result = await svc.RegisterByEmailAsync(req, ipAddress: null);

        result.User.Email.Should().Be("test@example.com");
        result.User.Username.Should().Be("testuser");
        result.AccessToken.Should().NotBeNullOrEmpty();
        result.RefreshToken.Should().NotBeNullOrEmpty();
        result.ExpiresAt.Should().BeAfter(DateTime.UtcNow);
    }

    [Fact]
    public async Task RegisterByEmailAsync_rejects_duplicate_email()
    {
        var svc = CreateService();
        var req = new RegisterByEmailRequest("dup@example.com", "Pass12345", "user1", null);
        await svc.RegisterByEmailAsync(req, null);

        var act = async () => await svc.RegisterByEmailAsync(
            new RegisterByEmailRequest("dup@example.com", "Different123", "user2", null), null);

        await act.Should().ThrowAsync<InvalidOperationException>();
    }

    [Fact]
    public async Task RegisterByEmailAsync_rejects_short_password()
    {
        var svc = CreateService();
        var req = new RegisterByEmailRequest("short@example.com", "abc", "u", null);

        var act = async () => await svc.RegisterByEmailAsync(req, null);
        await act.Should().ThrowAsync<ArgumentException>();
    }

    [Fact]
    public async Task LoginByEmailAsync_succeeds_with_correct_password()
    {
        var svc = CreateService();
        await svc.RegisterByEmailAsync(
            new RegisterByEmailRequest("login@example.com", "Correct123", "loginuser", null), null);

        var result = await svc.LoginByEmailAsync(
            new LoginByEmailRequest("login@example.com", "Correct123"), null);

        result.AccessToken.Should().NotBeNullOrEmpty();
    }

    [Fact]
    public async Task LoginByEmailAsync_fails_with_wrong_password()
    {
        var svc = CreateService();
        await svc.RegisterByEmailAsync(
            new RegisterByEmailRequest("login@example.com", "Correct123", "loginuser", null), null);

        var act = async () => await svc.LoginByEmailAsync(
            new LoginByEmailRequest("login@example.com", "WrongPass"), null);

        await act.Should().ThrowAsync<UnauthorizedAccessException>();
    }

    [Fact]
    public async Task RefreshAsync_issues_new_tokens_and_revokes_old_session()
    {
        var svc = CreateService();
        var initial = await svc.RegisterByEmailAsync(
            new RegisterByEmailRequest("refresh@example.com", "Pass12345", "refreshuser", null), null);

        var refreshed = await svc.RefreshAsync(
            new RefreshRequest(initial.AccessToken, initial.RefreshToken));

        refreshed.AccessToken.Should().NotBe(initial.AccessToken);
        refreshed.RefreshToken.Should().NotBe(initial.RefreshToken);

        // نشست قدیمی باید revoke شده باشد — refresh مجدد باید fail شود
        var act = async () => await svc.RefreshAsync(
            new RefreshRequest(initial.AccessToken, initial.RefreshToken));
        await act.Should().ThrowAsync<UnauthorizedAccessException>();
    }

    [Fact]
    public async Task LogoutAsync_revokes_session()
    {
        var svc = CreateService();
        var auth = await svc.RegisterByEmailAsync(
            new RegisterByEmailRequest("logout@example.com", "Pass12345", "logoutuser", null), null);

        await svc.LogoutAsync(auth.User.Id, auth.RefreshToken);

        // refresh بعد از logout باید fail شود
        var act = async () => await svc.RefreshAsync(
            new RefreshRequest(auth.AccessToken, auth.RefreshToken));
        await act.Should().ThrowAsync<UnauthorizedAccessException>();
    }
}

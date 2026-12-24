using FluentAssertions;
using Microsoft.Extensions.Logging.Abstractions;
using Nava.Core.Infrastructure.Sms;
using Nava.Services.Infrastructure.Sms;
using Xunit;

namespace Nava.Tests.Sms;

/// <summary>
/// تست‌های ConsoleSmsProvider. بخش ۹.۸ سند MVP-SPEC.
/// </summary>
public class ConsoleSmsProviderTests
{
    [Fact]
    public async Task SendOtpAsync_returns_success_with_message_id()
    {
        // Arrange
        var logger = NullLogger<ConsoleSmsProvider>.Instance;
        var provider = new ConsoleSmsProvider(logger);

        // Act
        var result = await provider.SendOtpAsync("09120000000", "123456");

        // Assert
        result.Success.Should().BeTrue();
        result.ProviderMessageId.Should().NotBeNullOrEmpty();
    }

    [Fact]
    public void ProviderName_returns_Console()
    {
        var logger = NullLogger<ConsoleSmsProvider>.Instance;
        var provider = new ConsoleSmsProvider(logger);

        provider.ProviderName.Should().Be("Console");
    }

    [Fact]
    public async Task SendOtpAsync_does_not_throw_on_long_phone()
    {
        var logger = NullLogger<ConsoleSmsProvider>.Instance;
        var provider = new ConsoleSmsProvider(logger);

        var act = async () => await provider.SendOtpAsync("09120000000", "123456");

        await act.Should().NotThrowAsync();
    }
}

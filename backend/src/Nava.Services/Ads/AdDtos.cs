using Nava.Core.Entities;

namespace Nava.Services.Ads;

public record AdDto(
    Guid Id,
    string Title,
    string SponsorName,
    string Type,
    string? AudioUrl,
    string? ImageUrl,
    long DurationMs)
{
    public static AdDto From(Ad a) => new(a.Id, a.Title, a.SponsorName, a.Type, a.AudioUrl, a.ImageUrl, a.DurationMs);
}

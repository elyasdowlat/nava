using Nava.Services.Catalog;

namespace Nava.Services.Recommendations;

public record RecommendationDto(
    List<TrackDto> Tracks,
    List<AlbumDto> Albums,
    string BasedOn)
{
    public static RecommendationDto Empty(string reason = "هنوز داده کافی نیست.") =>
        new([], [], reason);
}

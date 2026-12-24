using Nava.Core.Enums;

namespace Nava.Core.Entities;

/// <summary>
/// آلبوم موسیقی (یا EP یا Single).
/// </summary>
public class Album
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid ArtistId { get; set; }
    public Artist? Artist { get; set; }

    public string Title { get; set; } = string.Empty;
    public string? LocalizedTitle { get; set; }
    public string? CoverUrl { get; set; }

    public DateTime ReleaseDate { get; set; }
    public AlbumType Type { get; set; } = AlbumType.Album;

    public bool IsExplicit { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Navigation
    public ICollection<Track> Tracks { get; set; } = new List<Track>();
}

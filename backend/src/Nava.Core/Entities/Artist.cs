namespace Nava.Core.Entities;

/// <summary>
/// هنرمند موسیقی.
/// </summary>
public class Artist
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public string Name { get; set; } = string.Empty;
    public string? LocalizedName { get; set; }
    public string? Bio { get; set; }
    public string? ImageUrl { get; set; }

    public int MonthlyListeners { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Navigation
    public ICollection<Album> Albums { get; set; } = new List<Album>();
    public ICollection<Track> TopTracks { get; set; } = new List<Track>();
}

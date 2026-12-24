using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Nava.Core.Entities;
using Nava.Core.Enums;
using Nava.Data;

namespace Nava.Api.Controllers;

/// <summary>Content management endpoints. Every route requires an Admin JWT role.</summary>
[ApiController]
[Authorize(Roles = "Admin")]
[Route("admin/catalog")]
public sealed class AdminCatalogController(NavaDbContext db, IWebHostEnvironment environment) : ControllerBase
{
    [HttpGet("dashboard")]
    public async Task<IActionResult> Dashboard(CancellationToken ct) => Ok(new
    {
        artists = await db.Artists.CountAsync(ct),
        albums = await db.Albums.CountAsync(ct),
        tracks = await db.Tracks.CountAsync(ct),
        genres = await db.Genres.CountAsync(ct),
        recentAlbums = await db.Albums.Include(a => a.Artist).OrderByDescending(a => a.CreatedAt)
            .Take(8).Select(a => new { a.Id, a.Title, artistName = a.Artist!.Name, a.ReleaseDate, trackCount = a.Tracks.Count })
            .ToListAsync(ct)
    });

    [HttpGet("artists")]
    public async Task<IActionResult> Artists([FromQuery] string? q, CancellationToken ct)
    {
        var query = db.Artists.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(q)) query = query.Where(a => a.Name.Contains(q) || (a.LocalizedName != null && a.LocalizedName.Contains(q)));
        return Ok(await query.OrderBy(a => a.Name).Select(a => new { a.Id, a.Name, a.LocalizedName, a.Bio, a.ImageUrl, a.MonthlyListeners, albumCount = a.Albums.Count }).ToListAsync(ct));
    }

    [HttpPost("artists")]
    public async Task<IActionResult> CreateArtist(ArtistInput input, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(input.Name)) return BadRequest(new { error = "نام هنرمند الزامی است." });
        var artist = new Artist { Name = input.Name.Trim(), LocalizedName = Clean(input.LocalizedName), Bio = Clean(input.Bio), ImageUrl = Clean(input.ImageUrl) };
        db.Artists.Add(artist); await db.SaveChangesAsync(ct); return Ok(new { artist.Id });
    }

    [HttpPut("artists/{id:guid}")]
    public async Task<IActionResult> UpdateArtist(Guid id, ArtistInput input, CancellationToken ct)
    {
        var artist = await db.Artists.FindAsync([id], ct); if (artist is null) return NotFound();
        if (string.IsNullOrWhiteSpace(input.Name)) return BadRequest(new { error = "نام هنرمند الزامی است." });
        artist.Name = input.Name.Trim(); artist.LocalizedName = Clean(input.LocalizedName); artist.Bio = Clean(input.Bio); artist.ImageUrl = Clean(input.ImageUrl);
        await db.SaveChangesAsync(ct); return NoContent();
    }

    [HttpDelete("artists/{id:guid}")]
    public async Task<IActionResult> DeleteArtist(Guid id, CancellationToken ct)
    {
        var artist = await db.Artists.Include(a => a.Albums).FirstOrDefaultAsync(a => a.Id == id, ct); if (artist is null) return NotFound();
        if (artist.Albums.Count != 0) return Conflict(new { error = "هنرمندی که آلبوم دارد حذف نمی‌شود. ابتدا آلبوم‌ها را منتقل یا حذف کنید." });
        db.Artists.Remove(artist); await db.SaveChangesAsync(ct); return NoContent();
    }

    [HttpGet("albums")]
    public async Task<IActionResult> Albums([FromQuery] string? q, CancellationToken ct)
    {
        var query = db.Albums.AsNoTracking().Include(a => a.Artist).AsQueryable();
        if (!string.IsNullOrWhiteSpace(q)) query = query.Where(a => a.Title.Contains(q) || a.Artist!.Name.Contains(q));
        return Ok(await query.OrderByDescending(a => a.ReleaseDate).Select(a => new { a.Id, a.ArtistId, artistName = a.Artist!.Name, a.Title, a.LocalizedTitle, a.CoverUrl, a.ReleaseDate, type = a.Type.ToString(), a.IsExplicit, trackCount = a.Tracks.Count }).ToListAsync(ct));
    }

    [HttpPost("albums")]
    public async Task<IActionResult> CreateAlbum(AlbumInput input, CancellationToken ct)
    {
        if (!await db.Artists.AnyAsync(a => a.Id == input.ArtistId, ct)) return BadRequest(new { error = "هنرمند انتخاب‌شده وجود ندارد." });
        if (!Enum.TryParse<AlbumType>(input.Type, true, out var type)) return BadRequest(new { error = "نوع آلبوم نامعتبر است." });
        if (string.IsNullOrWhiteSpace(input.Title)) return BadRequest(new { error = "عنوان آلبوم الزامی است." });
        var album = new Album { ArtistId = input.ArtistId, Title = input.Title.Trim(), LocalizedTitle = Clean(input.LocalizedTitle), CoverUrl = Clean(input.CoverUrl), ReleaseDate = input.ReleaseDate, Type = type, IsExplicit = input.IsExplicit };
        db.Albums.Add(album); await db.SaveChangesAsync(ct); return Ok(new { album.Id });
    }

    [HttpPut("albums/{id:guid}")]
    public async Task<IActionResult> UpdateAlbum(Guid id, AlbumInput input, CancellationToken ct)
    {
        var album = await db.Albums.FindAsync([id], ct); if (album is null) return NotFound();
        if (!await db.Artists.AnyAsync(a => a.Id == input.ArtistId, ct)) return BadRequest(new { error = "هنرمند انتخاب‌شده وجود ندارد." });
        if (!Enum.TryParse<AlbumType>(input.Type, true, out var type)) return BadRequest(new { error = "نوع آلبوم نامعتبر است." });
        if (string.IsNullOrWhiteSpace(input.Title)) return BadRequest(new { error = "عنوان آلبوم الزامی است." });
        album.ArtistId = input.ArtistId; album.Title = input.Title.Trim(); album.LocalizedTitle = Clean(input.LocalizedTitle); album.CoverUrl = Clean(input.CoverUrl); album.ReleaseDate = input.ReleaseDate; album.Type = type; album.IsExplicit = input.IsExplicit;
        await db.SaveChangesAsync(ct); return NoContent();
    }

    [HttpDelete("albums/{id:guid}")]
    public async Task<IActionResult> DeleteAlbum(Guid id, CancellationToken ct)
    {
        var album = await db.Albums.Include(a => a.Tracks).FirstOrDefaultAsync(a => a.Id == id, ct); if (album is null) return NotFound();
        if (album.Tracks.Count != 0) return Conflict(new { error = "آلبوم دارای ترک است؛ ابتدا ترک‌ها را حذف کنید." });
        db.Albums.Remove(album); await db.SaveChangesAsync(ct); return NoContent();
    }

    [HttpGet("tracks")]
    public async Task<IActionResult> Tracks([FromQuery] string? q, CancellationToken ct)
    {
        var query = db.Tracks.AsNoTracking().Include(t => t.Album).ThenInclude(a => a!.Artist).AsQueryable();
        if (!string.IsNullOrWhiteSpace(q)) query = query.Where(t => t.Title.Contains(q) || t.Album!.Title.Contains(q) || t.Album.Artist!.Name.Contains(q));
        return Ok(await query.OrderBy(t => t.Album!.Title).ThenBy(t => t.TrackNumber).Take(250).Select(t => new { t.Id, t.AlbumId, albumTitle = t.Album!.Title, artistName = t.Album.Artist!.Name, t.Title, t.LocalizedTitle, t.TrackNumber, t.DurationMs, t.IsExplicit, t.PreviewUrl, t.Lyrics, t.SyncedLyrics, genres = t.Genres.Select(g => g.Id), moods = t.Moods.Select(m => m.Id), audioFiles = t.AudioFiles.Select(f => new { f.Id, quality = f.Quality.ToString(), f.ManifestUrl, f.Codec, f.BitrateKbps }) }).ToListAsync(ct));
    }

    [HttpPost("tracks")]
    public async Task<IActionResult> CreateTrack(TrackInput input, CancellationToken ct)
    {
        var error = await ValidateTrack(input, ct); if (error is not null) return BadRequest(new { error });
        var track = new Track { AlbumId = input.AlbumId, Title = input.Title.Trim(), LocalizedTitle = Clean(input.LocalizedTitle), TrackNumber = input.TrackNumber, DurationMs = input.DurationMs, IsExplicit = input.IsExplicit, PreviewUrl = Clean(input.PreviewUrl), Lyrics = Clean(input.Lyrics), SyncedLyrics = Clean(input.SyncedLyrics) };
        await SetTaxonomy(track, input.GenreIds, input.MoodIds, ct);
        AddAudio(track, input.AudioFiles); db.Tracks.Add(track); await db.SaveChangesAsync(ct); return Ok(new { track.Id });
    }

    [HttpPut("tracks/{id:guid}")]
    public async Task<IActionResult> UpdateTrack(Guid id, TrackInput input, CancellationToken ct)
    {
        var track = await db.Tracks.Include(t => t.AudioFiles).Include(t => t.Genres).Include(t => t.Moods).FirstOrDefaultAsync(t => t.Id == id, ct); if (track is null) return NotFound();
        var error = await ValidateTrack(input, ct); if (error is not null) return BadRequest(new { error });
        track.AlbumId = input.AlbumId; track.Title = input.Title.Trim(); track.LocalizedTitle = Clean(input.LocalizedTitle); track.TrackNumber = input.TrackNumber; track.DurationMs = input.DurationMs; track.IsExplicit = input.IsExplicit; track.PreviewUrl = Clean(input.PreviewUrl); track.Lyrics = Clean(input.Lyrics); track.SyncedLyrics = Clean(input.SyncedLyrics);
        await SetTaxonomy(track, input.GenreIds, input.MoodIds, ct);
        db.AudioFiles.RemoveRange(track.AudioFiles); track.AudioFiles.Clear(); AddAudio(track, input.AudioFiles);
        await db.SaveChangesAsync(ct); return NoContent();
    }

    [HttpDelete("tracks/{id:guid}")]
    public async Task<IActionResult> DeleteTrack(Guid id, CancellationToken ct)
    {
        var track = await db.Tracks.FindAsync([id], ct); if (track is null) return NotFound();
        if (await db.Likes.AnyAsync(x => x.TrackId == id, ct) || await db.Plays.AnyAsync(x => x.TrackId == id, ct) || await db.PlaylistItems.AnyAsync(x => x.TrackId == id, ct))
            return Conflict(new { error = "این ترک سابقهٔ پخش یا استفاده در کتابخانه دارد و حذف مستقیم آن ممکن نیست." });
        db.Tracks.Remove(track); await db.SaveChangesAsync(ct); return NoContent();
    }

    [HttpGet("lookups")]
    public async Task<IActionResult> Lookups(CancellationToken ct) => Ok(new
    {
        artists = await db.Artists.AsNoTracking().OrderBy(a => a.Name).Select(a => new { a.Id, a.Name }).ToListAsync(ct),
        albums = await db.Albums.AsNoTracking().Include(a => a.Artist).OrderBy(a => a.Title).Select(a => new { a.Id, a.Title, artistName = a.Artist!.Name }).ToListAsync(ct),
        genres = await db.Genres.AsNoTracking().OrderBy(g => g.Name).Select(g => new { g.Id, g.Name, g.Slug }).ToListAsync(ct),
        moods = await db.Moods.AsNoTracking().OrderBy(m => m.Name).Select(m => new { m.Id, m.Name, m.Slug }).ToListAsync(ct)
    });

    [HttpPost("uploads")]
    [RequestSizeLimit(105_000_000)]
    public async Task<IActionResult> Upload([FromForm] IFormFile file, [FromQuery] string kind, CancellationToken ct)
    {
        var extensions = kind switch { "cover" => new[] { ".jpg", ".jpeg", ".png", ".webp" }, "audio" => new[] { ".mp3", ".aac", ".m4a", ".flac", ".wav", ".ogg" }, _ => null };
        if (extensions is null) return BadRequest(new { error = "نوع فایل نامعتبر است." });
        var max = kind == "cover" ? 8 * 1024 * 1024 : 100 * 1024 * 1024;
        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (file.Length == 0 || file.Length > max || !extensions.Contains(extension)) return BadRequest(new { error = "فرمت یا اندازهٔ فایل پذیرفته نیست." });
        var folder = Path.Combine(environment.WebRootPath ?? Path.Combine(environment.ContentRootPath, "wwwroot"), "uploads", kind);
        Directory.CreateDirectory(folder);
        var name = $"{Guid.NewGuid():N}{extension}";
        await using (var stream = System.IO.File.Create(Path.Combine(folder, name))) await file.CopyToAsync(stream, ct);
        return Ok(new { url = $"/uploads/{kind}/{name}", name, size = file.Length });
    }

    private async Task<string?> ValidateTrack(TrackInput input, CancellationToken ct)
    {
        if (!await db.Albums.AnyAsync(a => a.Id == input.AlbumId, ct)) return "آلبوم انتخاب‌شده وجود ندارد.";
        if (string.IsNullOrWhiteSpace(input.Title) || input.TrackNumber < 1 || input.DurationMs < 1) return "عنوان، شماره و مدت‌زمان معتبر ترک الزامی است.";
        if (await db.Tracks.AnyAsync(t => t.AlbumId == input.AlbumId && t.TrackNumber == input.TrackNumber && t.Id != input.Id, ct)) return "این شمارهٔ ترک قبلاً در آلبوم ثبت شده است.";
        if (input.AudioFiles?.Any(f => !Enum.TryParse<AudioQuality>(f.Quality, true, out _)) == true) return "کیفیت فایل صوتی نامعتبر است.";
        if (input.AudioFiles?.GroupBy(f => f.Quality, StringComparer.OrdinalIgnoreCase).Any(g => g.Count() > 1) == true) return "برای هر کیفیت فقط یک فایل ثبت کنید.";
        if (input.GenreIds?.Distinct().Count() != input.GenreIds?.Count || input.MoodIds?.Distinct().Count() != input.MoodIds?.Count) return "دسته‌بندی تکراری انتخاب شده است.";
        if (input.GenreIds?.Count > 0 && await db.Genres.CountAsync(g => input.GenreIds.Contains(g.Id), ct) != input.GenreIds.Count) return "یکی از ژانرهای انتخاب‌شده معتبر نیست.";
        if (input.MoodIds?.Count > 0 && await db.Moods.CountAsync(m => input.MoodIds.Contains(m.Id), ct) != input.MoodIds.Count) return "یکی از حال‌وهوای انتخاب‌شده معتبر نیست.";
        return null;
    }

    private async Task SetTaxonomy(Track track, List<Guid>? genreIds, List<Guid>? moodIds, CancellationToken ct)
    {
        var genres = genreIds is { Count: > 0 } ? await db.Genres.Where(g => genreIds.Contains(g.Id)).ToListAsync(ct) : [];
        var moods = moodIds is { Count: > 0 } ? await db.Moods.Where(m => moodIds.Contains(m.Id)).ToListAsync(ct) : [];
        track.Genres.Clear(); foreach (var genre in genres) track.Genres.Add(genre);
        track.Moods.Clear(); foreach (var mood in moods) track.Moods.Add(mood);
    }

    private static void AddAudio(Track track, List<AudioInput>? files)
    {
        if (files is null) return;
        foreach (var item in files)
            if (Enum.TryParse<AudioQuality>(item.Quality, true, out var quality) && !string.IsNullOrWhiteSpace(item.ManifestUrl))
                track.AudioFiles.Add(new AudioFile { Quality = quality, ManifestUrl = item.ManifestUrl.Trim(), Codec = string.IsNullOrWhiteSpace(item.Codec) ? "aac" : item.Codec.Trim(), BitrateKbps = Math.Max(1, item.BitrateKbps) });
    }

    private static string? Clean(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    public sealed record ArtistInput(string Name, string? LocalizedName, string? Bio, string? ImageUrl);
    public sealed record AlbumInput(Guid ArtistId, string Title, string? LocalizedTitle, string? CoverUrl, DateTime ReleaseDate, string Type, bool IsExplicit);
    public sealed record AudioInput(string Quality, string ManifestUrl, string? Codec, int BitrateKbps);
    public sealed record TrackInput(Guid AlbumId, string Title, string? LocalizedTitle, int TrackNumber, long DurationMs, bool IsExplicit, string? PreviewUrl, string? Lyrics, string? SyncedLyrics, List<AudioInput>? AudioFiles, List<Guid>? GenreIds = null, List<Guid>? MoodIds = null, Guid? Id = null);
}

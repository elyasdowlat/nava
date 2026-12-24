using Microsoft.EntityFrameworkCore;
using Nava.Core.Entities;

namespace Nava.Data;

/// <summary>
/// DbContext اصلی Nava.
/// پایگاه داده: SQL Server 2022 (تصمیم #۲۵).
/// </summary>
public class NavaDbContext : DbContext
{
    public NavaDbContext(DbContextOptions<NavaDbContext> options) : base(options)
    {
    }

    // --- Core entities ---
    public DbSet<User> Users => Set<User>();
    public DbSet<Artist> Artists => Set<Artist>();
    public DbSet<Album> Albums => Set<Album>();
    public DbSet<Track> Tracks => Set<Track>();
    public DbSet<AudioFile> AudioFiles => Set<AudioFile>();
    public DbSet<Genre> Genres => Set<Genre>();
    public DbSet<Mood> Moods => Set<Mood>();

    // --- Library ---
    public DbSet<Playlist> Playlists => Set<Playlist>();
    public DbSet<PlaylistItem> PlaylistItems => Set<PlaylistItem>();
    public DbSet<Like> Likes => Set<Like>();
    public DbSet<Follow> Follows => Set<Follow>();

    // --- Activity ---
    public DbSet<Play> Plays => Set<Play>();
    public DbSet<SearchHistory> SearchHistory => Set<SearchHistory>();
    public DbSet<Session> Sessions => Set<Session>();

    // --- Ads ---
    public DbSet<Ad> Ads => Set<Ad>();
    public DbSet<AdImpression> AdImpressions => Set<AdImpression>();

    // --- V2 ---
    public DbSet<Notification> Notifications => Set<Notification>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // --- User ---
        modelBuilder.Entity<User>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.PhoneNumber).HasMaxLength(20);
            e.Property(x => x.Email).HasMaxLength(320);
            e.Property(x => x.Username).HasMaxLength(64).IsRequired();
            e.Property(x => x.PasswordHash).HasMaxLength(255);
            e.Property(x => x.Role).HasConversion<string>().HasMaxLength(16);
            e.Property(x => x.SubscriptionTier).HasConversion<string>().HasMaxLength(16);
            e.Property(x => x.Locale).HasMaxLength(8);
            e.Property(x => x.Theme).HasMaxLength(16);
            e.Property(x => x.DisplayName).HasMaxLength(128);
            e.Property(x => x.AvatarUrl).HasMaxLength(512);

            // شماره موبایل یا ایمیل باید منحصربه‌فرد باشند (در صورت وجود)
            e.HasIndex(x => x.PhoneNumber).IsUnique().HasFilter("[PhoneNumber] IS NOT NULL");
            e.HasIndex(x => x.Email).IsUnique().HasFilter("[Email] IS NOT NULL");
            e.HasIndex(x => x.Username).IsUnique();
        });

        // --- Artist ---
        modelBuilder.Entity<Artist>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Name).HasMaxLength(256).IsRequired();
            e.Property(x => x.LocalizedName).HasMaxLength(256);
            e.Property(x => x.Bio).HasMaxLength(2000);
            e.Property(x => x.ImageUrl).HasMaxLength(512);
        });

        // --- Album ---
        modelBuilder.Entity<Album>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Title).HasMaxLength(256).IsRequired();
            e.Property(x => x.LocalizedTitle).HasMaxLength(256);
            e.Property(x => x.CoverUrl).HasMaxLength(512);
            e.Property(x => x.Type).HasConversion<string>().HasMaxLength(16);

            e.HasOne(x => x.Artist)
                .WithMany(a => a.Albums)
                .HasForeignKey(x => x.ArtistId)
                .OnDelete(DeleteBehavior.Restrict);

            e.HasIndex(x => x.ArtistId);
            e.HasIndex(x => x.ReleaseDate);
        });

        // --- Track ---
        modelBuilder.Entity<Track>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Title).HasMaxLength(256).IsRequired();
            e.Property(x => x.LocalizedTitle).HasMaxLength(256);
            e.Property(x => x.PreviewUrl).HasMaxLength(512);
            // Lyrics و SyncedLyrics — بدون MaxLength → nvarchar(max) در SQL Server، TEXT در SQLite

            e.HasOne(x => x.Album)
                .WithMany(a => a.Tracks)
                .HasForeignKey(x => x.AlbumId)
                .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(x => x.Artist)
                .WithMany(a => a.TopTracks)
                .HasForeignKey(x => x.ArtistId)
                .OnDelete(DeleteBehavior.SetNull)
                .IsRequired(false);

            e.HasIndex(x => x.AlbumId);
            e.HasIndex(x => x.PlayCount);
        });

        // --- AudioFile ---
        modelBuilder.Entity<AudioFile>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.ManifestUrl).HasMaxLength(1024).IsRequired();
            e.Property(x => x.Codec).HasMaxLength(16);
            e.Property(x => x.Quality).HasConversion<string>().HasMaxLength(16);

            e.HasOne(x => x.Track)
                .WithMany(t => t.AudioFiles)
                .HasForeignKey(x => x.TrackId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasIndex(x => new { x.TrackId, x.Quality }).IsUnique();
        });

        // --- Genre & Mood (many-to-many with Track) ---
        modelBuilder.Entity<Genre>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Name).HasMaxLength(64).IsRequired();
            e.Property(x => x.Slug).HasMaxLength(64).IsRequired();
            e.HasIndex(x => x.Slug).IsUnique();
        });

        modelBuilder.Entity<Mood>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Name).HasMaxLength(64).IsRequired();
            e.Property(x => x.Slug).HasMaxLength(64).IsRequired();
            e.HasIndex(x => x.Slug).IsUnique();
        });

        // Track-Genre many-to-many
        modelBuilder.Entity<Track>()
            .HasMany(t => t.Genres)
            .WithMany(g => g.Tracks)
            .UsingEntity(j => j.ToTable("TrackGenres"));

        modelBuilder.Entity<Track>()
            .HasMany(t => t.Moods)
            .WithMany(m => m.Tracks)
            .UsingEntity(j => j.ToTable("TrackMoods"));

        // --- Playlist ---
        modelBuilder.Entity<Playlist>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Title).HasMaxLength(256).IsRequired();
            e.Property(x => x.Description).HasMaxLength(1000);
            e.Property(x => x.CoverUrl).HasMaxLength(512);

            e.HasOne(x => x.User)
                .WithMany(u => u.Playlists)
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasIndex(x => x.UserId);
        });

        // --- PlaylistItem ---
        modelBuilder.Entity<PlaylistItem>(e =>
        {
            e.HasKey(x => x.Id);

            e.HasOne(x => x.Playlist)
                .WithMany(p => p.Items)
                .HasForeignKey(x => x.PlaylistId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasOne(x => x.Track)
                .WithMany(t => t.PlaylistItems)
                .HasForeignKey(x => x.TrackId)
                .OnDelete(DeleteBehavior.Restrict);

            e.HasIndex(x => new { x.PlaylistId, x.Position });
        });

        // --- Like ---
        modelBuilder.Entity<Like>(e =>
        {
            e.HasKey(x => x.Id);

            e.HasOne(x => x.User)
                .WithMany(u => u.Likes)
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasOne(x => x.Track)
                .WithMany(t => t.Likes)
                .HasForeignKey(x => x.TrackId)
                .OnDelete(DeleteBehavior.Restrict);

            e.HasIndex(x => new { x.UserId, x.TrackId }).IsUnique();
        });

        // --- Follow ---
        modelBuilder.Entity<Follow>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.TargetType).HasConversion<string>().HasMaxLength(16);

            e.HasOne(x => x.User)
                .WithMany()
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasIndex(x => new { x.UserId, x.TargetType, x.TargetId }).IsUnique();
        });

        // --- Play ---
        modelBuilder.Entity<Play>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Context).HasConversion<string>().HasMaxLength(16);

            e.HasOne(x => x.User)
                .WithMany(u => u.Plays)
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasOne(x => x.Track)
                .WithMany(t => t.Plays)
                .HasForeignKey(x => x.TrackId)
                .OnDelete(DeleteBehavior.Restrict);

            e.HasIndex(x => new { x.UserId, x.PlayedAt });
        });

        // --- SearchHistory ---
        modelBuilder.Entity<SearchHistory>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Query).HasMaxLength(256).IsRequired();

            e.HasOne(x => x.User)
                .WithMany()
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasIndex(x => new { x.UserId, x.SearchedAt });
        });

        // --- Session ---
        modelBuilder.Entity<Session>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.RefreshTokenHash).HasMaxLength(128).IsRequired();
            e.Property(x => x.DeviceInfo).HasMaxLength(512);
            e.Property(x => x.IpAddress).HasMaxLength(64);

            e.HasOne(x => x.User)
                .WithMany(u => u.Sessions)
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasIndex(x => x.RefreshTokenHash).IsUnique();
            e.HasIndex(x => x.ExpiresAt);
        });

        // --- Ad ---
        modelBuilder.Entity<Ad>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Title).HasMaxLength(256).IsRequired();
            e.Property(x => x.SponsorName).HasMaxLength(128).IsRequired();
            e.Property(x => x.Type).HasMaxLength(16);
            e.Property(x => x.AudioUrl).HasMaxLength(1024);
            e.Property(x => x.ImageUrl).HasMaxLength(1024);
            e.Property(x => x.TargetCountry).HasMaxLength(8);
        });

        // --- AdImpression ---
        modelBuilder.Entity<AdImpression>(e =>
        {
            e.HasKey(x => x.Id);

            e.HasOne(x => x.User)
                .WithMany()
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade)
                .IsRequired(false);

            e.HasOne(x => x.Ad)
                .WithMany(a => a.Impressions)
                .HasForeignKey(x => x.AdId)
                .OnDelete(DeleteBehavior.Restrict);

            e.HasIndex(x => new { x.UserId, x.PlayedAt });
        });

        // --- Notification ---
        modelBuilder.Entity<Notification>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Type).HasMaxLength(32);
            e.Property(x => x.Title).HasMaxLength(256).IsRequired();
            e.Property(x => x.Body).HasMaxLength(1000);
            e.Property(x => x.Data).HasMaxLength(2000);

            e.HasOne(x => x.User)
                .WithMany()
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasIndex(x => new { x.UserId, x.CreatedAt });
        });
    }
}

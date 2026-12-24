using Bogus;
using Microsoft.EntityFrameworkCore;
using Nava.Core.Entities;
using Nava.Core.Enums;
using Nava.Data;

namespace Nava.Data.Seed;

/// <summary>
/// تولید دادهٔ نمونهٔ موسیقی (بدون فایل صوتی واقعی — فقط فراداده).
/// بخش ۹.۱۰ سند MVP-SPEC.
/// </summary>
public static class DataSeeder
{
    private static readonly string[] PersianArtistNames =
    {
        "محمدرضا چراغی", "سارا صدر", "آرش بهاری", "نگار حسینی", "کاوه یغمایی",
        "مرجان گروسی", "بابک سلطانی", "الناز شریفی", "پویا کیانی", "دریا مرادی",
        "سامان رستگار", "آیدا مصطفوی", "امیرحسین نوری", "سمیرا احمدی", "رضا فلاحی"
    };

    private static readonly string[] EnglishArtistNames =
    {
        "Noor Sounds", "Crimson Avenue", "Velvet Echo", "Lunar Tide", "Saffron Beats",
        "Iron Cedar", "Mira Lane", "Orion Drift", "Hana Verve", "Static Bloom",
        "Kite Theory", "Aria North", "Sage Halo", "Echo Field", "River Vance"
    };

    private static readonly string[] PersianAlbumTitles =
    {
        "رویای پنهان", "سکوت شب", "بازگشت", "آینه", "نسیم",
        "پرتگاه", "رنگ‌های گمشده", "تعظیم", "آوای باران", "سراب"
    };

    private static readonly string[] EnglishAlbumTitles =
    {
        "Hidden Dream", "Night Silence", "Return", "Mirror", "Breeze",
        "Precipice", "Lost Colors", "Reverence", "Rain Song", "Mirage",
        "Northern Lights", "Tide Pools", "Late Hours", "Quiet Cities"
    };

    private static readonly string[] PersianTrackTitles =
    {
        "آغاز", "پایان", "سفر", "خانه", "بغض",
        "خاطره", "تنهایی", "آزادی", "خواب", "بیداری",
        "نگاه", "صدا", "سکوت", "گذر", "توقف"
    };

    private static readonly string[] EnglishTrackTitles =
    {
        "Begin", "End", "Journey", "Home", "Lump",
        "Memory", "Solitude", "Freedom", "Sleep", "Awake",
        "Glance", "Sound", "Silence", "Passage", "Halt",
        "Drift", "Calm", "Surge", "Voyage", "Stay"
    };

    private static readonly (string Name, string Slug)[] Genres =
    {
        ("Pop", "pop"), ("Rock", "rock"), ("Traditional", "traditional"),
        ("Electronic", "electronic"), ("Hip-Hop", "hip-hop"), ("Classical", "classical"),
        ("Iranian Pop", "iranian-pop"), ("Iranian Rock", "iranian-rock")
    };

    private static readonly (string Name, string Slug)[] Moods =
    {
        ("Calm", "calm"), ("Energetic", "energetic"),
        ("Focus", "focus"), ("Night", "night"),
        ("Workout", "workout")
    };

    // --- نمونه متن ترانه (plain text) ---
    private static readonly string[] SampleLyrics =
    {
        "شب آرام می‌آید\nستاره‌ها یکی یکی روشن می‌شوند\nصدای باد در شاخه‌ها\nآوازی از دور برپا می‌شود\n\nهر قدم، نغمه‌ای نو\nهر لحظه، داستانی دیگر\nموسیقی، رفیق تنهایی\nدر سکوت، همدم شب‌های ما",
        "در جستجوی آرامش\nمی‌گردم در دل آسمان\nپرنده‌ای که پرواز کرد\nرها از قفس، رها از زمان\n\nآزادی، کلمه‌ای است که می‌خوانم\nآزادی، رویایی که می‌بینم\nدر هر نت، در هر صدا\nآواز زندگی را می‌شنوم",
        "باران می‌بارد روی پنجره\nخاطرات گذشته بیدار می‌شوند\nلبخندی از دور\nگفتن «به‌ یادم باش»\n\nزمان می‌گذرد ولی\nآواز تو در من می‌ماند\nمثل ملودی همیشگی\nکه هرگز فراموش نمی‌شود",
        "راه طولانی است\nولی قدم برمی‌دارم\nکوه بلند است\nولی نگاه می‌کنم به بالا\n\nهر تپش قلب، یک ریتم\nهر نفس، یک آواز\nدر مسیر زندگی\nموسیقی، راهنمای من است",
        "شبگاه ساکت است\nفقط صدای موسیقی\nنوری از دور می‌درخشد\nنگاهی به فردا\n\nدر سکوت شب\nافکار به رقص درمی‌آیند\nهر نت، یک خاطره\nهر صدا، یک احساس"
    };

    // --- نمونه متن ترانهٔ همگام‌سازی‌شده (LRC format) ---
    private static readonly string[] SampleSyncedLyrics =
    {
        "[00:00.00]شب آرام می‌آید\n[00:05.00]ستاره‌ها یکی یکی روشن می‌شوند\n[00:10.00]صدای باد در شاخه‌ها\n[00:15.00]آوازی از دور برپا می‌شود\n[00:20.00]هر قدم، نغمه‌ای نو\n[00:25.00]هر لحظه، داستانی دیگر\n[00:30.00]موسیقی، رفیق تنهایی",
        "[00:00.00]در جستجوی آرامش\n[00:04.00]می‌گردم در دل آسمان\n[00:08.00]پرنده‌ای که پرواز کرد\n[00:12.00]رها از قفس، رها از زمان\n[00:16.00]آزادی، کلمه‌ای است که می‌خوانم\n[00:20.00]آزادی، رویایی که می‌بینم\n[00:24.00]در هر نت، در هر صدا\n[00:28.00]آواز زندگی را می‌شنوم",
        "[00:00.00]باران می‌بارد روی پنجره\n[00:03.00]خاطرات گذشته بیدار می‌شوند\n[00:06.00]لبخندی از دور\n[00:09.00]گفتن «به‌ یادم باش»\n[00:12.00]زمان می‌گذرد ولی\n[00:15.00]آواز تو در من می‌ماند\n[00:18.00]مثل ملودی همیشگی\n[00:21.00]که هرگز فراموش نمی‌شود",
        "[00:00.00]راه طولانی است\n[00:04.00]ولی قدم برمی‌دارم\n[00:08.00]کوه بلند است\n[00:12.00]ولی نگاه می‌کنم به بالا\n[00:16.00]هر تپش قلب، یک ریتم\n[00:20.00]هر نفس، یک آواز\n[00:24.00]در مسیر زندگی\n[00:28.00]موسیقی، راهنمای من است",
        "[00:00.00]شبگاه ساکت است\n[00:04.00]فقط صدای موسیقی\n[00:08.00]نوری از دور می‌درخشد\n[00:12.00]نگاهی به فردا\n[00:16.00]در سکوت شب\n[00:20.00]افکار به رقص درمی‌آیند\n[00:24.00]هر نت، یک خاطره\n[00:28.00]هر صدا، یک احساس"
    };

    public static async Task SeedAsync(NavaDbContext db, int artistCount = 15, int albumCount = 25, int trackCount = 20)
    {
        // trackCount = 20 چون ۲۰ فایل صوتی نمونه با ffmpeg تولید شده است.
        // برای تعداد بیشتر، ابتدا اسکریپت generate-samples.py را اجرا کن.
        // اگر دادهٔ موجود است، skip
        if (await db.Artists.AnyAsync()) return;

        var rng = new Random(42); // deterministic seed

        // Genres
        var genres = Genres.Select(g => new Genre { Name = g.Name, Slug = g.Slug }).ToList();
        db.Genres.AddRange(genres);

        // Moods
        var moods = Moods.Select(m => new Mood { Name = m.Name, Slug = m.Slug }).ToList();
        db.Moods.AddRange(moods);

        // Artists
        var artists = new List<Artist>();
        for (var i = 0; i < artistCount; i++)
        {
            var isIranian = i % 2 == 0;
            artists.Add(new Artist
            {
                Name = isIranian ? PersianArtistNames[i % PersianArtistNames.Length] : EnglishArtistNames[i % EnglishArtistNames.Length],
                LocalizedName = isIranian ? PersianArtistNames[i % PersianArtistNames.Length] : null,
                Bio = $"Sample artist #{i + 1} for Nava MVP",
                ImageUrl = null, // در V1 بدون تصویر واقعی
                MonthlyListeners = rng.Next(1000, 100_000)
            });
        }
        db.Artists.AddRange(artists);

        // Albums
        var albums = new List<Album>();
        for (var i = 0; i < albumCount; i++)
        {
            var artist = artists[rng.Next(artists.Count)];
            var isIranian = (artist.Name == artist.LocalizedName);
            var releaseDate = DateTime.UtcNow.AddDays(-rng.Next(1, 1000));

            albums.Add(new Album
            {
                ArtistId = artist.Id,
                Title = isIranian
                    ? PersianAlbumTitles[rng.Next(PersianAlbumTitles.Length)] + " " + (i + 1)
                    : EnglishAlbumTitles[rng.Next(EnglishAlbumTitles.Length)] + " " + (i + 1),
                LocalizedTitle = isIranian ? PersianAlbumTitles[rng.Next(PersianAlbumTitles.Length)] : null,
                CoverUrl = null,
                ReleaseDate = releaseDate,
                Type = rng.Next(3) == 0 ? AlbumType.Single : (rng.Next(3) == 0 ? AlbumType.Ep : AlbumType.Album),
                IsExplicit = rng.Next(10) < 2
            });
        }
        db.Albums.AddRange(albums);

        // Tracks
        var tracks = new List<Track>();
        for (var i = 0; i < trackCount; i++)
        {
            var album = albums[rng.Next(albums.Count)];
            var isIranian = !string.IsNullOrEmpty(album.LocalizedTitle);

            var track = new Track
            {
                AlbumId = album.Id,
                Title = isIranian
                    ? PersianTrackTitles[rng.Next(PersianTrackTitles.Length)]
                    : EnglishTrackTitles[rng.Next(EnglishTrackTitles.Length)],
                LocalizedTitle = isIranian
                    ? PersianTrackTitles[rng.Next(PersianTrackTitles.Length)]
                    : null,
                TrackNumber = (tracks.Count(t => t.AlbumId == album.Id) + 1),
                DurationMs = rng.Next(60_000, 240_000), // 1 تا 4 دقیقه
                IsExplicit = album.IsExplicit || rng.Next(15) < 2,
                // استفاده از فایل‌های صوتی واقعی تولیدشده با ffmpeg
                // فایل‌ها در wwwroot/samples/ ذخیره شده‌اند
                PreviewUrl = $"/samples/preview/track-{i + 1:000}.aac",
                PlayCount = rng.Next(0, 50_000),
                // متن ترانه — ۷۰٪ ترک‌ها lyrics دارند
                Lyrics = rng.Next(10) < 7 ? SampleLyrics[i % SampleLyrics.Length] : null,
                SyncedLyrics = rng.Next(10) < 7 ? SampleSyncedLyrics[i % SampleSyncedLyrics.Length] : null
            };

            // Genres و Moods تصادفی
            var trackGenres = genres.OrderBy(_ => Guid.NewGuid()).Take(rng.Next(1, 3)).ToList();
            foreach (var g in trackGenres) track.Genres.Add(g);

            var trackMoods = moods.OrderBy(_ => Guid.NewGuid()).Take(rng.Next(0, 2)).ToList();
            foreach (var m in trackMoods) track.Moods.Add(m);

            // AudioFile preview
            track.AudioFiles.Add(new AudioFile
            {
                Quality = AudioQuality.Preview,
                ManifestUrl = $"/samples/preview/track-{i + 1:000}.aac",
                Codec = "aac",
                BitrateKbps = 64
            });

            // AudioFile standard
            track.AudioFiles.Add(new AudioFile
            {
                Quality = AudioQuality.Standard,
                ManifestUrl = $"/samples/full/track-{i + 1:000}.aac",
                Codec = "aac",
                BitrateKbps = 128
            });

            tracks.Add(track);
        }
        db.Tracks.AddRange(tracks);

        await db.SaveChangesAsync();

        // --- کاربر نمونه Premium برای تست دانلود آفلاین ---
        if (!await db.Users.AnyAsync(u => u.Email == "premium@nava.example"))
        {
            db.Users.Add(new User
            {
                Email = "premium@nava.example",
                Username = "premium_user",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("Premium123", 12),
                DisplayName = "کاربر Premium",
                Locale = "fa",
                Theme = "dark",
                SubscriptionTier = Nava.Core.Enums.SubscriptionTier.Premium,
                SubscriptionExpiresAt = DateTime.UtcNow.AddYears(1)
            });
            await db.SaveChangesAsync();
        }

        // --- کاربر ادمین برای مدیریت کاتالوگ (آپلود موزیک و ...) ---
        if (!await db.Users.AnyAsync(u => u.Role == UserRole.Admin))
        {
            db.Users.Add(new User
            {
                Email = "admin@nava.example",
                Username = "admin",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin123", 12),
                DisplayName = "مدیر نوا",
                Locale = "fa",
                Theme = "dark",
                Role = UserRole.Admin,
                SubscriptionTier = Nava.Core.Enums.SubscriptionTier.Premium,
                SubscriptionExpiresAt = DateTime.UtcNow.AddYears(10)
            });
            await db.SaveChangesAsync();
        }

        // --- تبلیغات نمونه ---
        if (!await db.Ads.AnyAsync())
        {
            var sampleAds = new[]
            {
                new Ad
                {
                    Title = "نوا Premium — بدون تبلیغ گوش دهید",
                    SponsorName = "Nava",
                    Type = "Audio",
                    AudioUrl = "/samples/preview/track-001.aac",
                    DurationMs = 15_000,
                    IsActive = true
                },
                new Ad
                {
                    Title = "فروشگاه موسیقی — بهترین هدفون‌ها",
                    SponsorName = "MusicStore",
                    Type = "Audio",
                    AudioUrl = "/samples/preview/track-002.aac",
                    DurationMs = 20_000,
                    IsActive = true
                },
                new Ad
                {
                    Title = "کنسرت زنده — همین حالا بلیت بخر",
                    SponsorName = "ConcertLive",
                    Type = "Audio",
                    AudioUrl = "/samples/preview/track-003.aac",
                    DurationMs = 15_000,
                    IsActive = true
                },
                new Ad
                {
                    Title = "اپلیکیشن مسیر — رانندگی آسان‌تر",
                    SponsorName = "MasirApp",
                    Type = "Audio",
                    AudioUrl = "/samples/preview/track-004.aac",
                    DurationMs = 30_000,
                    IsActive = true
                },
                new Ad
                {
                    Title = "کافه موسیقی — فضایی برای هنرمندان",
                    SponsorName = "MusicCafe",
                    Type = "Audio",
                    AudioUrl = "/samples/preview/track-005.aac",
                    DurationMs = 20_000,
                    IsActive = true
                }
            };
            db.Ads.AddRange(sampleAds);
            await db.SaveChangesAsync();
        }

        // --- نمونه اعلان‌ها (V2) ---
        var premiumUser = await db.Users.FirstOrDefaultAsync(u => u.Email == "premium@nava.example");
        if (premiumUser is not null && !await db.Notifications.AnyAsync(n => n.UserId == premiumUser.Id))
        {
            db.Notifications.Add(new Nava.Core.Entities.Notification
            {
                UserId = premiumUser.Id,
                Type = "NewRelease",
                Title = "آلبوم جدید منتشر شد",
                Body = "«رویای پنهان» از هنرمند محمدرضا چراغی اکنون در دسترس است.",
                Data = "{\"albumId\":\"sample\"}",
                ReadAt = null
            });
            db.Notifications.Add(new Nava.Core.Entities.Notification
            {
                UserId = premiumUser.Id,
                Type = "Social",
                Title = "کاربر جدیدی را دنبال کنید",
                Body = "کاربران با سلیقهٔ مشابه شما در نوا هستند.",
                Data = null,
                ReadAt = null
            });
            await db.SaveChangesAsync();
        }
    }
}

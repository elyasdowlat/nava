using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Nava.Core.Entities;
using Nava.Core.Enums;
using Nava.Services.Auth;
using Nava.Services.Library;
using Nava.Tests.Helpers;
using Xunit;

namespace Nava.Tests.Library;

/// <summary>
/// تست‌های LibraryService. بخش F-06, F-07, F-08 سند MVP-SPEC.
/// </summary>
public class LibraryServiceTests : SqliteTestBase
{
    private readonly LibraryService _svc;
    private readonly Guid _userId;

    public LibraryServiceTests()
    {
        _svc = new LibraryService(Db);
        // ساخت یک کاربر تستی
        var user = new User
        {
            Email = "lib@example.com",
            Username = "libuser",
            PasswordHash = "fake-hash",
            Locale = "fa",
            Theme = "dark"
        };
        Db.Users.Add(user);
        Db.SaveChanges();
        _userId = user.Id;
    }

    [Fact]
    public async Task LikeTrack_and_unlike_works()
    {
        var track = await Db.Tracks.FirstAsync();

        await _svc.LikeTrackAsync(_userId, track.Id);
        var liked = await _svc.GetLikedTracksAsync(_userId);
        liked.Should().ContainSingle(t => t.Id == track.Id);

        await _svc.UnlikeTrackAsync(_userId, track.Id);
        var afterUnlike = await _svc.GetLikedTracksAsync(_userId);
        afterUnlike.Should().NotContain(t => t.Id == track.Id);
    }

    [Fact]
    public async Task LikeTrack_is_idempotent()
    {
        var track = await Db.Tracks.FirstAsync();
        await _svc.LikeTrackAsync(_userId, track.Id);
        // دوباره — نباید exception بدهد
        var act = async () => await _svc.LikeTrackAsync(_userId, track.Id);
        await act.Should().NotThrowAsync();
    }

    [Fact]
    public async Task LikeTrack_throws_for_unknown_track()
    {
        var act = async () => await _svc.LikeTrackAsync(_userId, Guid.NewGuid());
        await act.Should().ThrowAsync<InvalidOperationException>();
    }

    [Fact]
    public async Task CreatePlaylist_and_get_by_owner()
    {
        var created = await _svc.CreatePlaylistAsync(_userId,
            new CreatePlaylistRequest("My Playlist", "desc", IsPublic: false));

        var fetched = await _svc.GetPlaylistAsync(created.Id, _userId);
        fetched.Should().NotBeNull();
        fetched!.Title.Should().Be("My Playlist");
    }

    [Fact]
    public async Task GetPlaylist_returns_null_for_private_playlist_of_other_user()
    {
        var created = await _svc.CreatePlaylistAsync(_userId,
            new CreatePlaylistRequest("Private", null, IsPublic: false));

        var fetched = await _svc.GetPlaylistAsync(created.Id, requestingUserId: Guid.NewGuid());
        fetched.Should().BeNull();
    }

    [Fact]
    public async Task GetPlaylist_returns_public_playlist_for_anyone()
    {
        var created = await _svc.CreatePlaylistAsync(_userId,
            new CreatePlaylistRequest("Public", null, IsPublic: true));

        var fetched = await _svc.GetPlaylistAsync(created.Id, requestingUserId: Guid.NewGuid());
        fetched.Should().NotBeNull();
    }

    [Fact]
    public async Task AddTracks_adds_and_increments_position()
    {
        var playlist = await _svc.CreatePlaylistAsync(_userId,
            new CreatePlaylistRequest("P", null, false));

        var tracks = await Db.Tracks.Take(3).ToListAsync();
        var trackIds = tracks.Select(t => t.Id).ToList();

        var updated = await _svc.AddTracksAsync(playlist.Id, _userId,
            new AddToPlaylistRequest(trackIds));

        updated.Should().NotBeNull();
        // نیاز به reload برای Items.Count درست
        var fresh = await _svc.GetPlaylistAsync(playlist.Id, _userId);
        fresh!.TrackCount.Should().Be(3);
    }

    [Fact]
    public async Task Follow_and_unfollow_works()
    {
        var artist = await Db.Artists.FirstAsync();

        await _svc.FollowAsync(_userId, FollowTargetType.Artist, artist.Id);
        // idempotent
        await _svc.FollowAsync(_userId, FollowTargetType.Artist, artist.Id);

        await _svc.UnfollowAsync(_userId, FollowTargetType.Artist, artist.Id);

        var follows = Db.Follows.Where(f => f.UserId == _userId).ToList();
        follows.Should().BeEmpty();
    }
}

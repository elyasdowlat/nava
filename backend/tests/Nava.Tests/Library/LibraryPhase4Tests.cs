using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Nava.Core.Entities;
using Nava.Core.Enums;
using Nava.Services.Library;
using Nava.Tests.Helpers;
using Xunit;

namespace Nava.Tests.Library;

/// <summary>
/// تست‌های Phase 4: RemoveItem, IsFollowing, GetPlaylistDetail.
/// </summary>
public class LibraryPhase4Tests : SqliteTestBase
{
    private readonly LibraryService _svc;
    private readonly Guid _userId;

    public LibraryPhase4Tests()
    {
        _svc = new LibraryService(Db);
        var user = new User
        {
            Email = "p4@example.com",
            Username = "p4user",
            PasswordHash = "fake",
            Locale = "fa",
            Theme = "dark"
        };
        Db.Users.Add(user);
        Db.SaveChanges();
        _userId = user.Id;
    }

    [Fact]
    public async Task GetPlaylistDetailAsync_returns_items_with_tracks()
    {
        var playlist = await _svc.CreatePlaylistAsync(_userId,
            new CreatePlaylistRequest("P", null, false));

        var track = await Db.Tracks.FirstAsync();
        await _svc.AddTracksAsync(playlist.Id, _userId, new AddToPlaylistRequest([track.Id]));

        var detail = await _svc.GetPlaylistDetailAsync(playlist.Id, _userId);
        detail.Should().NotBeNull();
        detail!.Items.Should().HaveCount(1);
        detail.Items[0].Track.Id.Should().Be(track.Id);
        detail.Items[0].Track.Title.Should().Be(track.Title);
    }

    [Fact]
    public async Task RemoveItemAsync_removes_item_and_reorders_positions()
    {
        var playlist = await _svc.CreatePlaylistAsync(_userId,
            new CreatePlaylistRequest("P", null, false));

        var tracks = await Db.Tracks.Take(3).ToListAsync();
        var trackIds = tracks.Select(t => t.Id).ToList();
        await _svc.AddTracksAsync(playlist.Id, _userId, new AddToPlaylistRequest(trackIds));

        var detail = await _svc.GetPlaylistDetailAsync(playlist.Id, _userId);
        var middleItemId = detail!.Items[1].Id;

        var ok = await _svc.RemoveItemAsync(playlist.Id, middleItemId, _userId);
        ok.Should().BeTrue();

        var after = await _svc.GetPlaylistDetailAsync(playlist.Id, _userId);
        after!.Items.Should().HaveCount(2);
        // positions باید 1 و 2 باشند (بدون gap)
        after.Items.Select(i => i.Position).Should().BeEquivalentTo(new[] { 1, 2 });
    }

    [Fact]
    public async Task RemoveItemAsync_returns_false_for_non_owner()
    {
        var playlist = await _svc.CreatePlaylistAsync(_userId,
            new CreatePlaylistRequest("P", null, false));
        var otherUser = Guid.NewGuid();

        var ok = await _svc.RemoveItemAsync(playlist.Id, Guid.NewGuid(), otherUser);
        ok.Should().BeFalse();
    }

    [Fact]
    public async Task IsFollowingAsync_returns_correct_state()
    {
        var artist = await Db.Artists.FirstAsync();

        (await _svc.IsFollowingAsync(_userId, FollowTargetType.Artist, artist.Id))
            .Should().BeFalse();

        await _svc.FollowAsync(_userId, FollowTargetType.Artist, artist.Id);

        (await _svc.IsFollowingAsync(_userId, FollowTargetType.Artist, artist.Id))
            .Should().BeTrue();
    }

    [Fact]
    public async Task GetFollowingIdsAsync_returns_target_ids()
    {
        var artists = await Db.Artists.Take(2).ToListAsync();
        await _svc.FollowAsync(_userId, FollowTargetType.Artist, artists[0].Id);
        await _svc.FollowAsync(_userId, FollowTargetType.Artist, artists[1].Id);

        var ids = await _svc.GetFollowingIdsAsync(_userId, FollowTargetType.Artist);
        ids.Should().HaveCount(2);
        ids.Should().Contain(artists[0].Id);
        ids.Should().Contain(artists[1].Id);
    }
}

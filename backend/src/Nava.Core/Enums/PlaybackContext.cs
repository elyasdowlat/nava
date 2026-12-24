namespace Nava.Core.Enums;

/// <summary>
/// محتوای پخش که آهنگ از کجا آغاز شده. بخش ۹.۵ سند MVP-SPEC (جدول plays.context).
/// </summary>
public enum PlaybackContext
{
    Album = 0,
    Playlist = 1,
    Search = 2,
    Artist = 3,
    Library = 4,
    Direct = 5
}

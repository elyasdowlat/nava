"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { LikeButton } from "@/components/TrackMenu";
import { useAuth } from "@/lib/auth";
import { usePlayer } from "@/lib/player-store";

/**
 * صفحهٔ هر موسیقی: مشخصات ترک، متن ترانه و پنل «افزودن به پلی‌لیست».
 * کاربر از میان پلی‌لیست‌های خودش یکی را انتخاب می‌کند (یا پلی‌لیست جدید
 * می‌سازد) و همان ترک به آن اختصاص می‌یابد — بدون نیاز به کپی کردن شناسه‌ها.
 */
export default function TrackPage() {
  const params = useParams<{ id: string }>();
  const trackId = params.id;
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const { play, currentTrack, isPlaying, togglePlay } = usePlayer();
  const [newPlaylistTitle, setNewPlaylistTitle] = useState("");
  const [showNewPlaylist, setShowNewPlaylist] = useState(false);
  const [addedTo, setAddedTo] = useState<string[]>([]);

  const trackQuery = useQuery({
    queryKey: ["track", trackId],
    queryFn: () => api.getTrack(trackId),
    enabled: !!trackId,
  });

  const lyricsQuery = useQuery({
    queryKey: ["track-lyrics", trackId],
    queryFn: () => api.getLyrics(trackId),
    enabled: !!trackId,
  });

  const playlistsQuery = useQuery({
    queryKey: ["my-playlists"],
    queryFn: () => api.getMyPlaylists(),
    enabled: isAuthenticated,
  });

  const addToPlaylist = useMutation({
    mutationFn: ({ playlistId }: { playlistId: string }) =>
      api.addTracksToPlaylist(playlistId, [trackId]),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ["my-playlists"] });
      setAddedTo((ids) => [...ids, vars.playlistId]);
    },
  });

  const createPlaylistAndAdd = useMutation({
    mutationFn: async (title: string) => {
      const created = await api.createPlaylist(title);
      await api.addTracksToPlaylist(created.id, [trackId]);
      return created;
    },
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ["my-playlists"] });
      setAddedTo((ids) => [...ids, created.id]);
      setNewPlaylistTitle("");
      setShowNewPlaylist(false);
    },
  });

  if (trackQuery.isLoading) {
    return <div className="container-app py-20 text-center text-fg-muted">بارگذاری…</div>;
  }

  if (trackQuery.error || !trackQuery.data) {
    return (
      <div className="container-app py-20 text-center">
        <p className="text-fg-muted">ترک یافت نشد.</p>
        <Link href="/" className="mt-4 inline-block text-accent hover:underline">
          → خانه
        </Link>
      </div>
    );
  }

  const track = trackQuery.data;
  const lyrics = lyricsQuery.data;
  const isCurrent = currentTrack?.id === track.id;
  const playlists = playlistsQuery.data ?? [];
  const formatMs = (ms: number) => {
    const total = Math.floor(ms / 1000);
    return `${Math.floor(total / 60)}:${(total % 60).toString().padStart(2, "0")}`;
  };

  return (
    <div className="container-app py-6 md:py-10">
      {/* Header */}
      <div className="mb-8 flex flex-col gap-5 md:flex-row md:items-end">
        <div className="flex h-44 w-44 md:h-56 md:w-56 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-accent/30 to-accent-strong/20 text-7xl font-bold text-accent">
          {track.title.charAt(0)}
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <span className="text-xs text-fg-muted">ترک</span>
          <h1 className="text-3xl font-bold text-fg md:text-5xl">{track.title}</h1>
          {track.localizedTitle && (
            <p className="text-lg text-fg-muted">{track.localizedTitle}</p>
          )}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-fg-muted">
            {track.artistId ? (
              <Link href={`/artist/${track.artistId}`} className="text-fg hover:text-accent hover:underline">
                {track.artistName}
              </Link>
            ) : (
              <span className="text-fg">{track.artistName}</span>
            )}
            <span>•</span>
            <Link href={`/album/${track.albumId}`} className="hover:text-fg hover:underline">
              آلبوم {track.albumTitle}
            </Link>
          </div>
          <div className="flex items-center gap-3 text-xs text-fg-muted">
            <span>{formatMs(track.durationMs)}</span>
            <span>•</span>
            <span>{track.playCount.toLocaleString("fa-IR")} بار پخش</span>
            {track.isExplicit && (
              <span className="rounded bg-bg-hover px-1.5 py-0.5 text-[10px]">Explicit</span>
            )}
          </div>
          <div className="mt-3 flex items-center gap-3">
            <Button
              onClick={() => (isCurrent ? togglePlay() : play(track, [track]))}
              className="self-start"
            >
              {isCurrent && isPlaying ? "❚❚ توقف" : "▶ پخش"}
            </Button>
            <LikeButton trackId={track.id} size="md" />
          </div>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Lyrics */}
        <section>
          <h2 className="mb-4 text-sm font-medium text-fg-muted">متن ترانه</h2>
          {lyrics?.isSynced && lyrics.syncedLyrics ? (
            <pre className="whitespace-pre-wrap rounded-lg border border-border bg-bg-elevated p-5 font-sans text-sm leading-7 text-fg">
              {lyrics.syncedLyrics.replace(/\[\d{2}:\d{2}\.\d{2,3}\]/g, "").trim()}
            </pre>
          ) : lyrics?.plainLyrics ? (
            <pre className="whitespace-pre-wrap rounded-lg border border-border bg-bg-elevated p-5 font-sans text-sm leading-7 text-fg">
              {lyrics.plainLyrics}
            </pre>
          ) : (
            <p className="rounded-lg border border-border bg-bg-elevated p-5 text-sm text-fg-subtle">
              متنی برای این ترک ثبت نشده است.
            </p>
          )}
        </section>

        {/* Add to playlist */}
        <aside>
          <div className="rounded-xl border border-border bg-bg-elevated p-4">
            <h2 className="mb-1 text-sm font-bold text-fg">افزودن به پلی‌لیست</h2>
            <p className="mb-3 text-xs text-fg-muted">
              {isAuthenticated
                ? "یکی از پلی‌لیست‌های خودت را انتخاب کن تا این ترک به آن اضافه شود."
                : "برای افزودن به پلی‌لیست ابتدا وارد حسابت شو."}
            </p>

            {!isAuthenticated ? (
              <Link
                href="/auth/login"
                className="inline-block rounded-md border border-border bg-bg px-4 py-2 text-sm text-fg hover:bg-bg-hover"
              >
                ورود به حساب
              </Link>
            ) : playlistsQuery.isLoading ? (
              <p className="text-xs text-fg-muted">بارگذاری پلی‌لیست‌ها…</p>
            ) : (
              <>
                {playlists.length === 0 && (
                  <p className="mb-3 text-xs text-fg-muted">هنوز پلی‌لیستی نداری — اولین را بساز:</p>
                )}
                <ul className="mb-3 flex max-h-64 flex-col gap-1 overflow-y-auto">
                  {playlists.map((p) => (
                    <li key={p.id}>
                      {addedTo.includes(p.id) ? (
                        <div className="flex items-center justify-between rounded-md bg-success/10 px-3 py-2 text-sm text-success">
                          <span className="truncate">{p.title}</span>
                          <span className="shrink-0 text-xs">✓ افزوده شد</span>
                        </div>
                      ) : (
                        <button
                          onClick={() => addToPlaylist.mutate({ playlistId: p.id })}
                          disabled={addToPlaylist.isPending}
                          className="flex w-full items-center justify-between rounded-md px-3 py-2 text-right text-sm text-fg transition hover:bg-bg-hover disabled:opacity-50"
                        >
                          <span className="min-w-0 truncate">{p.title}</span>
                          <span className="shrink-0 text-xs text-fg-muted">{p.trackCount} ترک</span>
                        </button>
                      )}
                    </li>
                  ))}
                </ul>

                {showNewPlaylist ? (
                  <div className="flex flex-col gap-2 rounded-md bg-bg p-3">
                    <input
                      type="text"
                      value={newPlaylistTitle}
                      onChange={(e) => setNewPlaylistTitle(e.target.value)}
                      placeholder="عنوان پلی‌لیست جدید"
                      className="w-full rounded-md border border-border bg-bg-elevated px-3 py-2 text-sm text-fg placeholder:text-fg-subtle focus:outline-none focus:ring-2 focus:ring-accent/50"
                    />
                    {createPlaylistAndAdd.error && (
                      <p className="text-xs text-danger">
                        {createPlaylistAndAdd.error instanceof Error ? createPlaylistAndAdd.error.message : "ساخت پلی‌لیست ناموفق بود."}
                      </p>
                    )}
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        loading={createPlaylistAndAdd.isPending}
                        disabled={!newPlaylistTitle.trim()}
                        onClick={() => createPlaylistAndAdd.mutate(newPlaylistTitle.trim())}
                      >
                        ساخت و افزودن ترک
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setShowNewPlaylist(false)}>
                        انصراف
                      </Button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowNewPlaylist(true)}
                    className="w-full rounded-md border border-dashed border-border-strong px-3 py-2 text-sm text-fg-muted transition hover:border-accent hover:text-fg"
                  >
                    ＋ ساخت پلی‌لیست جدید با این ترک
                  </button>
                )}
              </>
            )}
          </div>

          {/* Album shortcut */}
          <div className="mt-4 rounded-xl border border-border bg-bg-elevated p-4">
            <p className="text-xs text-fg-muted">از آلبوم</p>
            <Link href={`/album/${track.albumId}`} className="mt-1 block text-sm font-medium text-fg hover:text-accent">
              {track.albumTitle} ←
            </Link>
          </div>
        </aside>
      </div>

      <Link
        href="/"
        className="mt-8 inline-block rounded-md border border-border bg-bg-elevated px-4 py-2 text-sm hover:bg-bg-hover"
      >
        → بازگشت به خانه
      </Link>
    </div>
  );
}

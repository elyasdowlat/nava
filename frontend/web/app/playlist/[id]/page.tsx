"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useDeferredValue, useState } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/lib/auth";
import { usePlayer } from "@/lib/player-store";

export default function PlaylistPage() {
  const params = useParams<{ id: string }>();
  const playlistId = params.id;
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [justAddedIds, setJustAddedIds] = useState<string[]>([]);

  const { data: playlist, isLoading, error } = useQuery({
    queryKey: ["playlist-detail", playlistId],
    queryFn: () => api.getPlaylistDetail(playlistId),
    enabled: !!playlistId,
  });

  const removeItemMutation = useMutation({
    mutationFn: (itemId: string) => api.removePlaylistItem(playlistId, itemId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["playlist-detail", playlistId] }),
  });

  const addTrackMutation = useMutation({
    mutationFn: (trackId: string) => api.addTracksToPlaylist(playlistId, [trackId]),
    onSuccess: (_data, trackId) => {
      queryClient.invalidateQueries({ queryKey: ["playlist-detail", playlistId] });
      setJustAddedIds((ids) => [...ids, trackId]);
    },
  });

  const play = usePlayer((s) => s.play);

  // --- جستجوی ترک بر اساس عنوان یا نام خواننده ---
  const deferredSearch = useDeferredValue(search);
  const searchReady = deferredSearch.trim().length >= 2;

  const searchQuery = useQuery({
    queryKey: ["playlist-add-search", deferredSearch],
    queryFn: () => api.search(deferredSearch, 1, 10),
    enabled: !!playlist && user?.id === playlist.userId && searchReady,
  });

  if (isLoading) {
    return <div className="container-app py-20 text-center text-fg-muted">بارگذاری…</div>;
  }

  if (error || !playlist) {
    return (
      <div className="container-app py-20 text-center">
        <p className="text-fg-muted">پلی‌لیست یافت نشد یا خصوصی است.</p>
        <Link href="/library" className="mt-4 inline-block text-accent hover:underline">
          → کتابخانه
        </Link>
      </div>
    );
  }

  const isOwner = user?.id === playlist.userId;
  const tracks = playlist.items.map((i) => i.track);
  const existingTrackIds = new Set(playlist.items.map((i) => i.trackId));
  const searchResults = searchQuery.data?.tracks ?? [];

  return (
    <div className="container-app py-6 md:py-10">
      {/* Header */}
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end">
        <div className="h-40 w-40 md:h-56 md:w-56 flex-shrink-0 overflow-hidden rounded-lg bg-gradient-to-br from-accent/30 to-accent-strong/20">
          <div className="flex h-full w-full items-center justify-center text-6xl text-accent">♪</div>
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-xs text-fg-muted">
            {playlist.isPublic ? "عمومی" : "خصوصی"} پلی‌لیست
          </span>
          <h1 className="text-3xl md:text-5xl font-bold text-fg">{playlist.title}</h1>
          {playlist.description && (
            <p className="text-sm text-fg-muted">{playlist.description}</p>
          )}
          <div className="mt-2 flex items-center gap-3 text-xs text-fg-muted">
            <span>{playlist.trackCount} ترک</span>
            <span>•</span>
            <span>{Math.floor(playlist.totalDurationMs / 60000)} دقیقه</span>
          </div>

          {tracks.length > 0 && (
            <Button
              onClick={() => play(tracks[0], tracks)}
              className="mt-4 self-start"
            >
              ▶ پخش
            </Button>
          )}
        </div>
      </div>

      {/* Tracks */}
      <section className="mb-8">
        <h2 className="mb-4 text-sm font-medium text-fg-muted">ترک‌ها</h2>
        {tracks.length > 0 ? (
          <div className="flex flex-col gap-0.5">
            {playlist.items.map((item, i) => (
              <div key={item.id} className="group flex items-center gap-2">
                <div className="flex-1">
                  <div className="rounded-md hover:bg-bg-hover">
                    <div className="grid grid-cols-[2rem_1fr_auto_auto] items-center gap-3 px-2 py-2 text-sm">
                      <button
                        onClick={() => play(item.track, tracks)}
                        className="text-fg-muted hover:text-fg text-xs"
                      >
                        {i + 1}
                      </button>
                      <div className="min-w-0">
                        <Link
                          href={`/track/${item.track.id}`}
                          className="block truncate text-fg hover:text-accent hover:underline"
                        >
                          {item.track.title}
                        </Link>
                        <Link
                          href={`/artist/${item.track.artistId ?? item.track.albumId}`}
                          className="truncate text-xs text-fg-muted hover:text-fg"
                        >
                          {item.track.artistName}
                        </Link>
                      </div>
                      <span className="text-xs text-fg-muted">
                        {Math.floor(item.track.durationMs / 60000)}:{Math.floor((item.track.durationMs % 60000) / 1000).toString().padStart(2, "0")}
                      </span>
                      {isOwner && (
                        <button
                          onClick={() => removeItemMutation.mutate(item.id)}
                          className="text-fg-muted hover:text-danger text-xs"
                          title="حذف از پلی‌لیست"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-md border border-border bg-bg-elevated p-8 text-center">
            <p className="text-sm text-fg-muted">پلی‌لیست خالی است.</p>
            {isOwner && (
              <p className="mt-2 text-xs text-fg-subtle">
                از بخش «افزودن ترک با جستجو» در پایین صفحه، موسیقی را با عنوان یا نام خواننده پیدا و اضافه کن.
              </p>
            )}
          </div>
        )}
      </section>

      {/* Add track by search (title / artist) — for owner */}
      {isOwner && (
        <section className="border-t border-border pt-6">
          <h2 className="mb-3 text-sm font-medium text-fg-muted">افزودن ترک با جستجو</h2>
          <div className="relative max-w-md">
            <span className="absolute right-3 top-2.5 text-fg-subtle">⌕</span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="عنوان موسیقی یا نام خواننده…"
              className="w-full rounded-md border border-border bg-bg-elevated px-9 py-2 text-sm text-fg placeholder:text-fg-subtle focus:outline-none focus:ring-2 focus:ring-accent/50"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute left-2 top-2 rounded px-1.5 text-fg-subtle hover:text-fg"
                title="پاک‌کردن جستجو"
              >
                ✕
              </button>
            )}
          </div>

          {search.trim().length >= 2 && (
            <div className="mt-4 max-w-2xl rounded-md border border-border bg-bg-elevated">
              {searchQuery.isLoading ? (
                <div className="px-4 py-3 text-xs text-fg-muted">در حال جستجو…</div>
              ) : searchResults.length === 0 ? (
                <div className="px-4 py-3 text-xs text-fg-muted">
                  ترکی با این عنوان یا نام خواننده پیدا نشد.
                </div>
              ) : (
                <ul className="divide-y divide-border">
                  {searchResults.map((t) => {
                    const alreadyIn = existingTrackIds.has(t.id) || justAddedIds.includes(t.id);
                    return (
                      <li key={t.id} className="grid grid-cols-[1fr_auto] items-center gap-3 px-3 py-2.5 text-sm">
                        <div className="min-w-0">
                          <div className="truncate text-fg">{t.title}</div>
                          <div className="truncate text-xs text-fg-muted">
                            {t.artistName} • {t.albumTitle}
                          </div>
                        </div>
                        {alreadyIn ? (
                          <span className="shrink-0 rounded-md bg-success/10 px-2.5 py-1 text-xs text-success">
                            ✓ در پلی‌لیست
                          </span>
                        ) : (
                          <Button
                            size="sm"
                            variant="secondary"
                            loading={addTrackMutation.isPending && addTrackMutation.variables === t.id}
                            onClick={() => addTrackMutation.mutate(t.id)}
                          >
                            + افزودن
                          </Button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </section>
      )}

      <Link
        href="/library"
        className="mt-6 inline-block rounded-md border border-border bg-bg-elevated px-4 py-2 text-sm hover:bg-bg-hover"
      >
        → بازگشت به کتابخانه
      </Link>
    </div>
  );
}

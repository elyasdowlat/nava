"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type Track } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { usePlayer } from "@/lib/player-store";

/**
 * دکمهٔ پسندیدن قابل‌استفاده مجدد.
 */
export function LikeButton({ trackId, size = "sm" }: { trackId: string; size?: "sm" | "md" }) {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const likedQuery = useQuery({
    queryKey: ["liked-tracks"],
    queryFn: () => api.getLikedTracks(),
    enabled: isAuthenticated,
  });

  const isLiked = likedQuery.data?.some((t) => t.id === trackId) ?? false;

  const likeMutation = useMutation({
    mutationFn: () => (isLiked ? api.unlikeTrack(trackId) : api.likeTrack(trackId)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["liked-tracks"] }),
  });

  if (!isAuthenticated) return null;

  const sizeClass = size === "sm" ? "text-xs" : "text-sm";

  return (
    <button
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        likeMutation.mutate();
      }}
      className={`${sizeClass} transition hover:scale-110 ${
        isLiked ? "text-danger" : "text-fg-muted hover:text-fg"
      }`}
      title={isLiked ? "برداشتن پسند" : "پسندیدن"}
      aria-label={isLiked ? "برداشتن پسند" : "پسندیدن"}
    >
      {isLiked ? "♥" : "♡"}
    </button>
  );
}

/**
 * منوی راست‌کلیک / long-press روی ترک.
 * شامل: پخش، افزودن به پلی‌لیست، پسندیدن، رفتن به هنرمند/آلبوم.
 */
export function TrackContextMenu({
  track,
  children,
}: {
  track: Track;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [showPlaylistPicker, setShowPlaylistPicker] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { isAuthenticated, user } = useAuth();
  const queryClient = useQueryClient();
  const { play } = usePlayer();
  const isPremium = user?.isPremium ?? false;

  const playlistsQuery = useQuery({
    queryKey: ["my-playlists"],
    queryFn: () => api.getMyPlaylists(),
    enabled: isAuthenticated && showPlaylistPicker,
  });

  const addToPlaylist = useMutation({
    mutationFn: ({ playlistId }: { playlistId: string }) =>
      api.addTracksToPlaylist(playlistId, [track.id]),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-playlists"] });
      setShowPlaylistPicker(false);
      setOpen(false);
    },
  });

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
        setShowPlaylistPicker(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  function handleContextMenu(e: React.MouseEvent) {
    e.preventDefault();
    setOpen(true);
  }

  return (
    <div ref={menuRef} className="relative inline-block" onContextMenu={handleContextMenu}>
      {children}
      {open && (
        <div className="absolute left-0 top-full z-50 mt-1 w-56 rounded-md border border-border bg-bg-elevated shadow-lg">
          {!showPlaylistPicker ? (
            <ul className="py-1 text-sm">
              <li>
                <button
                  onClick={() => { play(track); setOpen(false); }}
                  className="block w-full px-3 py-2 text-right text-fg hover:bg-bg-hover"
                >
                  ▶ پخش
                </button>
              </li>
              {isAuthenticated && (
                <>
                  {isPremium && (
                    <li>
                      <button
                        onClick={async () => {
                          setDownloading(true);
                          try {
                            const dl = await api.getDownloadUrl(track.id);
                            // در وب: دانلود با fetch و ذخیره در IndexedDB (در V2 کامل)
                            // فعلاً فقط ثبت در سرور
                            await api.recordDownload(track.id);
                            // trigger download در مرورگر
                            window.open(`${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5045"}${dl.downloadUrl}`, "_blank");
                          } catch (e) {
                            console.error("Download failed", e);
                          } finally {
                            setDownloading(false);
                            setOpen(false);
                          }
                        }}
                        disabled={downloading}
                        className="block w-full px-3 py-2 text-right text-fg hover:bg-bg-hover disabled:opacity-50"
                      >
                        {downloading ? "در حال دانلود…" : "↓ دانلود (آفلاین)"}
                      </button>
                    </li>
                  )}
                  <li>
                    <button
                      onClick={() => setShowPlaylistPicker(true)}
                      className="block w-full px-3 py-2 text-right text-fg hover:bg-bg-hover"
                    >
                      + افزودن به پلی‌لیست
                    </button>
                  </li>
                  <li>
                    <Link
                      href={`/track/${track.id}`}
                      onClick={() => setOpen(false)}
                      className="block px-3 py-2 text-fg hover:bg-bg-hover"
                    >
                      ← صفحهٔ ترک
                    </Link>
                  </li>
                  {track.artistId ? (
                    <li className="border-t border-border">
                      <Link
                        href={`/artist/${track.artistId}`}
                        onClick={() => setOpen(false)}
                        className="block px-3 py-2 text-fg hover:bg-bg-hover"
                      >
                        ← هنرمند
                      </Link>
                    </li>
                  ) : null}
                  <li>
                    <Link
                      href={`/album/${track.albumId}`}
                      onClick={() => setOpen(false)}
                      className="block px-3 py-2 text-fg hover:bg-bg-hover"
                    >
                      ← آلبوم
                    </Link>
                  </li>
                </>
              )}
            </ul>
          ) : (
            <div className="py-1">
              <div className="px-3 py-2 text-xs text-fg-muted">افزودن به پلی‌لیست</div>
              {playlistsQuery.isLoading ? (
                <div className="px-3 py-2 text-xs text-fg-muted">بارگذاری…</div>
              ) : playlistsQuery.data && playlistsQuery.data.length > 0 ? (
                <ul className="max-h-48 overflow-y-auto">
                  {playlistsQuery.data.map((p) => (
                    <li key={p.id}>
                      <button
                        onClick={() => addToPlaylist.mutate({ playlistId: p.id })}
                        disabled={addToPlaylist.isPending}
                        className="block w-full px-3 py-2 text-right text-sm text-fg hover:bg-bg-hover disabled:opacity-50"
                      >
                        {p.title}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="px-3 py-2 text-xs text-fg-muted">پلی‌لیستی نداری.</div>
              )}
              <button
                onClick={() => setShowPlaylistPicker(false)}
                className="block w-full border-t border-border px-3 py-2 text-right text-xs text-fg-muted hover:bg-bg-hover"
              >
                ← بازگشت
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

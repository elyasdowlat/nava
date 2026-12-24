"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { TrackList } from "@/components/Cards";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export default function LibraryPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState("");

  const likedQuery = useQuery({
    queryKey: ["liked-tracks"],
    queryFn: () => api.getLikedTracks(),
    enabled: isAuthenticated,
  });

  const playlistsQuery = useQuery({
    queryKey: ["my-playlists"],
    queryFn: () => api.getMyPlaylists(),
    enabled: isAuthenticated,
  });

  const recentQuery = useQuery({
    queryKey: ["recently-played"],
    queryFn: () => api.getRecentlyPlayed(),
    enabled: isAuthenticated,
  });

  const createPlaylist = useMutation({
    mutationFn: (title: string) => api.createPlaylist(title),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-playlists"] });
      setNewPlaylistName("");
      setShowCreate(false);
    },
  });

  if (authLoading) {
    return <div className="container-app py-20 text-center text-fg-muted">بارگذاری…</div>;
  }

  if (!isAuthenticated) {
    return (
      <div className="container-app py-20 text-center">
        <h1 className="mb-4 text-2xl font-bold text-fg">کتابخانهٔ من</h1>
        <p className="mb-6 text-sm text-fg-muted">برای دیدن کتابخانهٔ خودت وارد شو.</p>
        <div className="flex justify-center gap-3">
          <Link href="/auth/login" className="rounded-md bg-accent-strong px-4 py-2 text-sm font-medium text-white">
            ورود
          </Link>
          <Link href="/auth/signup" className="rounded-md border border-border bg-bg-elevated px-4 py-2 text-sm font-medium text-fg">
            ثبت‌نام
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container-app py-6 md:py-10">
      <h1 className="mb-6 text-2xl md:text-3xl font-bold text-fg">کتابچهٔ من</h1>

      {/* Playlists */}
      <section className="mb-10">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-fg">پلی‌لیست‌ها</h2>
          <Button size="sm" variant="secondary" onClick={() => setShowCreate((v) => !v)}>
            + پلی‌لیست جدید
          </Button>
        </div>

        {showCreate && (
          <div className="mb-4 flex gap-2 rounded-md border border-border bg-bg-elevated p-3">
            <Input
              name="playlistName"
              placeholder="نام پلی‌لیست"
              value={newPlaylistName}
              onChange={(e) => setNewPlaylistName(e.target.value)}
              className="flex-1"
            />
            <Button
              onClick={() => newPlaylistName && createPlaylist.mutate(newPlaylistName)}
              loading={createPlaylist.isPending}
              disabled={!newPlaylistName}
            >
              ساخت
            </Button>
          </div>
        )}

        {playlistsQuery.isLoading ? (
          <div className="text-sm text-fg-muted">بارگذاری…</div>
        ) : playlistsQuery.data && playlistsQuery.data.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-6">
            {playlistsQuery.data.map((p) => (
              <Link
                key={p.id}
                href={`/playlist/${p.id}`}
                className="rounded-lg border border-border bg-bg-elevated p-3 transition hover:border-border-strong hover:bg-bg-hover"
              >
                <div className="mb-3 aspect-square w-full overflow-hidden rounded-md bg-gradient-to-br from-accent/30 to-accent-strong/20">
                  <div className="flex h-full w-full items-center justify-center text-3xl text-accent">
                    ♪
                  </div>
                </div>
                <h3 className="truncate text-sm font-medium text-fg">{p.title}</h3>
                <p className="truncate text-xs text-fg-muted">{p.trackCount} ترک</p>
              </Link>
            ))}
          </div>
        ) : (
          <div className="rounded-md border border-border bg-bg-elevated p-8 text-center">
            <p className="text-sm text-fg-muted">هنوز پلی‌لیستی نساختی.</p>
          </div>
        )}
      </section>

      {/* Liked tracks */}
      <section className="mb-10">
        <h2 className="mb-4 text-xl font-semibold text-fg">پسندیده‌ها</h2>
        {likedQuery.isLoading ? (
          <div className="text-sm text-fg-muted">بارگذاری…</div>
        ) : likedQuery.data && likedQuery.data.length > 0 ? (
          <TrackList tracks={likedQuery.data} />
        ) : (
          <div className="rounded-md border border-border bg-bg-elevated p-8 text-center">
            <p className="text-sm text-fg-muted">هنوز آهنگی پسند نکرده‌ای.</p>
          </div>
        )}
      </section>

      {/* Recently played */}
      {recentQuery.data && recentQuery.data.length > 0 && (
        <section>
          <h2 className="mb-4 text-xl font-semibold text-fg">اخیراً پخش‌شده</h2>
          <TrackList tracks={recentQuery.data.slice(0, 10)} />
        </section>
      )}
    </div>
  );
}

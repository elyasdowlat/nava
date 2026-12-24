"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { TrackList } from "@/components/Cards";
import { Button } from "@/components/ui/Button";
import { usePlayer } from "@/lib/player-store";

export default function AlbumPage() {
  const params = useParams<{ id: string }>();
  const albumId = params.id;

  const { data: album, isLoading, error } = useQuery({
    queryKey: ["album", albumId],
    queryFn: () => api.getAlbum(albumId),
    enabled: !!albumId,
  });

  const play = usePlayer((s) => s.play);

  if (isLoading) {
    return (
      <div className="container-app py-10">
        <div className="flex animate-pulse gap-6">
          <div className="h-48 w-48 rounded-lg bg-bg-muted" />
          <div className="flex-1 flex flex-col gap-3 py-4">
            <div className="h-6 w-32 bg-bg-muted rounded" />
            <div className="h-10 w-64 bg-bg-muted rounded" />
            <div className="h-4 w-48 bg-bg-muted rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !album) {
    return (
      <div className="container-app py-20 text-center">
        <p className="text-fg-muted">آلبوم یافت نشد.</p>
        <Link href="/" className="mt-4 inline-block text-accent hover:underline">بازگشت به خانه</Link>
      </div>
    );
  }

  return (
    <div className="container-app py-6 md:py-10">
      {/* Header */}
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end">
        <div className="h-40 w-40 md:h-56 md:w-56 flex-shrink-0 overflow-hidden rounded-lg bg-gradient-to-br from-accent/30 to-accent-strong/20">
          {album.coverUrl ? (
            <img src={album.coverUrl} alt={album.title} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-6xl font-bold text-accent">
              {album.title.charAt(0)}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-xs uppercase tracking-wide text-fg-muted">{album.type}</span>
          <h1 className="text-3xl md:text-5xl font-bold text-fg">{album.title}</h1>
          <Link
            href={`/artist/${album.artistId}`}
            className="text-sm text-fg-muted hover:text-accent"
          >
            {album.artistName}
          </Link>
          <div className="mt-2 flex items-center gap-3 text-xs text-fg-muted">
            <span>{album.trackCount} ترک</span>
            {album.isExplicit && (
              <span className="rounded border border-danger/30 px-1 text-[10px] text-danger">E</span>
            )}
            <span>•</span>
            <span>{new Date(album.releaseDate).toLocaleDateString("fa-IR")}</span>
          </div>

          {album.tracks.length > 0 && (
            <Button
              onClick={() => play(album.tracks[0], album.tracks)}
              className="mt-4 self-start"
            >
              ▶ پخش
            </Button>
          )}
        </div>
      </div>

      {/* Tracks */}
      <section>
        <h2 className="mb-4 text-sm font-medium text-fg-muted">ترک‌ها</h2>
        {album.tracks.length > 0 ? (
          <TrackList tracks={album.tracks} showAlbum={false} />
        ) : (
          <p className="text-sm text-fg-muted">آلبوم خالی است.</p>
        )}
      </section>
    </div>
  );
}

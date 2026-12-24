"use client";

import Link from "next/link";
import type { Album, Artist, Track } from "@/lib/api";
import { usePlayer } from "@/lib/player-store";
import { LikeButton, TrackContextMenu } from "./TrackMenu";

// --- AlbumCard ---

export function AlbumCard({ album }: { album: Album }) {
  const play = usePlayer((s) => s.play);

  return (
    <div className="group rounded-lg border border-border bg-bg-elevated p-3 transition hover:border-border-strong hover:bg-bg-hover">
      <Link href={`/album/${album.id}`} className="block">
        <div className="relative mb-3 aspect-square w-full overflow-hidden rounded-md bg-bg-muted">
          {album.coverUrl ? (
            <img src={album.coverUrl} alt={album.title} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-accent/30 to-accent-strong/20 text-4xl font-bold text-accent">
              {album.title.charAt(0)}
            </div>
          )}
        </div>
        <h3 className="truncate text-sm font-medium text-fg">{album.title}</h3>
        <p className="truncate text-xs text-fg-muted">{album.artistName}</p>
      </Link>
    </div>
  );
}

// --- ArtistCard ---

export function ArtistCard({ artist }: { artist: Artist }) {
  return (
    <Link
      href={`/artist/${artist.id}`}
      className="group flex flex-col items-center rounded-lg border border-border bg-bg-elevated p-4 transition hover:border-border-strong hover:bg-bg-hover"
    >
      <div className="mb-3 h-24 w-24 overflow-hidden rounded-full bg-bg-muted">
        {artist.imageUrl ? (
          <img src={artist.imageUrl} alt={artist.name} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-accent/30 to-accent-strong/20 text-2xl font-bold text-accent">
            {artist.name.charAt(0)}
          </div>
        )}
      </div>
      <h3 className="text-sm font-medium text-fg">{artist.name}</h3>
      <p className="text-xs text-fg-muted">هنرمند</p>
    </Link>
  );
}

// --- TrackRow ---

export function TrackRow({
  track,
  index,
  showAlbum = true,
  contextPlaylist,
}: {
  track: Track;
  index?: number;
  showAlbum?: boolean;
  contextPlaylist?: Track[];
}) {
  const { currentTrack, isPlaying, play, togglePlay } = usePlayer();
  const isCurrent = currentTrack?.id === track.id;
  const queue = contextPlaylist ?? [track];

  return (
    <TrackContextMenu track={track}>
    <div
      className={`group grid grid-cols-[2rem_1fr_auto_auto] items-center gap-3 rounded-md px-2 py-2 text-sm transition hover:bg-bg-hover ${
        isCurrent ? "bg-bg-hover" : ""
      }`}
    >
      <button
        onClick={() => (isCurrent ? togglePlay() : play(track, queue))}
        className="flex h-6 w-6 items-center justify-center text-fg-muted hover:text-fg"
        aria-label={isCurrent && isPlaying ? "توقف" : "پخش"}
      >
        {isCurrent && isPlaying ? (
          <PauseIcon />
        ) : (
          <span className="group-hover:hidden">{index ?? track.trackNumber}</span>
        )}
        {!isCurrent && <PlayIcon className="hidden group-hover:block" />}
      </button>

      <div className="min-w-0 flex flex-col">
        <Link
          href={`/track/${track.id}`}
          className={`truncate ${isCurrent ? "text-accent" : "text-fg"} hover:underline`}
        >
          {track.title}
        </Link>
        <span className="truncate text-xs text-fg-muted">{track.artistName}</span>
      </div>

      <div className="flex items-center gap-3 text-xs text-fg-muted">
        {showAlbum && (
          <Link href={`/album/${track.albumId}`} className="truncate hover:text-fg max-w-32 hidden md:block">
            {track.albumTitle}
          </Link>
        )}
        <span>{formatMs(track.durationMs)}</span>
      </div>

      <LikeButton trackId={track.id} />
    </div>
    </TrackContextMenu>
  );
}

export function TrackList({ tracks, showAlbum = true }: { tracks: Track[]; showAlbum?: boolean }) {
  return (
    <div className="flex flex-col gap-0.5">
      {tracks.map((t, i) => (
        <TrackRow key={t.id} track={t} index={i + 1} showAlbum={showAlbum} contextPlaylist={tracks} />
      ))}
    </div>
  );
}

// --- Icons ---

function PlayIcon({ className = "" }: { className?: string }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
      <path d="M6 4h4v16H6zM14 4h4v16h-4z" />
    </svg>
  );
}

function formatMs(ms: number): string {
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

"use client";

import Link from "next/link";
import { usePlayer, formatDuration } from "@/lib/player-store";
import { useEffect, useRef, useState } from "react";

export function PlayerBar({ onToggleLyrics }: { onToggleLyrics?: () => void }) {
  const {
    currentTrack,
    isPlaying,
    positionMs,
    durationMs,
    volume,
    shuffle,
    repeat,
    togglePlay,
    next,
    prev,
    setPosition,
    setVolume,
    toggleShuffle,
    cycleRepeat,
  } = usePlayer();

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [actualPos, setActualPos] = useState(positionMs);

  // شبیه‌سازی پیشرفت زمان (در V2 با audio واقعی جایگزین می‌شود)
  useEffect(() => {
    if (!isPlaying || !currentTrack) return;
    const interval = setInterval(() => {
      setActualPos((p) => {
        const next = p + 1000;
        if (next >= durationMs) {
          void usePlayer.getState().next();
          return 0;
        }
        setPosition(next);
        return next;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isPlaying, currentTrack, durationMs, setPosition]);

  useEffect(() => {
    setActualPos(positionMs);
  }, [positionMs, currentTrack]);

  if (!currentTrack) return null;

  const progress = durationMs > 0 ? (actualPos / durationMs) * 100 : 0;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-bg-elevated/95 backdrop-blur">
      <div className="flex h-16 items-center gap-3 px-3 md:gap-4 md:px-4">
        {/* Track info */}
        <div className="flex min-w-0 flex-1 items-center gap-3 md:flex-none md:w-64">
          <div className="h-10 w-10 flex-shrink-0 overflow-hidden rounded bg-gradient-to-br from-accent/30 to-accent-strong/20">
            <div className="flex h-full w-full items-center justify-center text-sm font-bold text-accent">
              {currentTrack.title.charAt(0)}
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <Link href={`/track/${currentTrack.id}`} className="block truncate text-xs font-medium text-fg hover:text-accent">
              {currentTrack.title}
            </Link>
            <div className="truncate text-[10px] text-fg-muted">{currentTrack.artistName}</div>
          </div>
        </div>

        {/* Center: controls + progress */}
        <div className="flex flex-1 flex-col items-center gap-1.5 md:max-w-2xl">
          <div className="flex items-center gap-2 md:gap-4">
            <button
              onClick={toggleShuffle}
              className={`text-xs transition ${shuffle ? "text-accent" : "text-fg-muted hover:text-fg"}`}
              title="shuffle"
              aria-label="shuffle"
            >
              <ShuffleIcon />
            </button>
            <button
              onClick={prev}
              className="text-fg-muted hover:text-fg"
              aria-label="قبلی"
            >
              <PrevIcon />
            </button>
            <button
              onClick={togglePlay}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-fg text-bg hover:scale-105 transition"
              aria-label={isPlaying ? "توقف" : "پخش"}
            >
              {isPlaying ? <PauseIcon /> : <PlayIcon />}
            </button>
            <button
              onClick={next}
              className="text-fg-muted hover:text-fg"
              aria-label="بعدی"
            >
              <NextIcon />
            </button>
            <button
              onClick={cycleRepeat}
              className={`text-xs transition ${repeat !== "off" ? "text-accent" : "text-fg-muted hover:text-fg"}`}
              title={`repeat: ${repeat}`}
              aria-label="repeat"
            >
              <RepeatIcon />
            </button>
          </div>

          <div className="flex w-full items-center gap-2 text-[10px] text-fg-muted">
            <span className="w-8 text-right tabular-nums">{formatDuration(actualPos)}</span>
            <div className="group relative h-1 flex-1 rounded-full bg-bg-muted">
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-accent"
                style={{ width: `${progress}%` }}
              />
              <input
                type="range"
                min={0}
                max={durationMs}
                value={actualPos}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setActualPos(val);
                  setPosition(val);
                }}
                className="absolute inset-0 w-full cursor-pointer opacity-0"
                aria-label="جابه‌جایی در آهنگ"
              />
            </div>
            <span className="w-8 tabular-nums">{formatDuration(durationMs)}</span>
          </div>
        </div>

        {/* Right: lyrics button + volume (desktop only) */}
        <div className="hidden md:flex w-64 items-center justify-end gap-2">
          {onToggleLyrics && currentTrack && (
            <button
              onClick={onToggleLyrics}
              className="text-xs text-fg-muted hover:text-accent"
              title="متن ترانه"
              aria-label="متن ترانه"
            >
              ♪ Lyrics
            </button>
          )}
          <span className="text-xs text-fg-muted">
            <VolumeIcon />
          </span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            className="h-1 w-20 cursor-pointer accent-accent"
            aria-label="صدا"
          />
        </div>
      </div>

      {/* Audio element مخفی — در V2 با فایل صوتی واقعی پر می‌شود */}
      <audio ref={audioRef} hidden />
    </div>
  );
}

function PlayIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}
function PauseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M6 4h4v16H6zM14 4h4v16h-4z" />
    </svg>
  );
}
function PrevIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z" />
    </svg>
  );
}
function NextIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M16 6h2v12h-2zm-9.5 6L15 6v12z" />
    </svg>
  );
}
function ShuffleIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
    </svg>
  );
}
function RepeatIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17 1l4 4-4 4M3 11V9a4 4 0 014-4h14M7 23l-4-4 4-4M21 13v2a4 4 0 01-4 4H3" />
    </svg>
  );
}
function VolumeIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
      <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3a4.5 4.5 0 00-2.5-4v8a4.5 4.5 0 002.5-4z" />
    </svg>
  );
}

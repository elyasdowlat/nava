"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, parseSyncedLyrics, findActiveLyricIndex } from "@/lib/api";
import { usePlayer } from "@/lib/player-store";

/**
 * پنل متن ترانه — با synced highlighting.
 * خط فعلی بر اساس positionMs هایلایت می‌شود و auto-scroll می‌شود.
 */
export function LyricsPanel({ onClose }: { onClose: () => void }) {
  const { currentTrack, positionMs } = usePlayer();
  const [showSynced, setShowSynced] = useState(true);
  const activeLineRef = useRef<HTMLDivElement | null>(null);

  const { data: lyrics, isLoading } = useQuery({
    queryKey: ["lyrics", currentTrack?.id],
    queryFn: () => api.getLyrics(currentTrack!.id),
    enabled: !!currentTrack,
  });

  const syncedLines = useMemo(() => {
    if (!lyrics?.syncedLyrics) return [];
    return parseSyncedLyrics(lyrics.syncedLyrics);
  }, [lyrics]);

  const activeIndex = useMemo(() => {
    if (syncedLines.length === 0) return -1;
    return findActiveLyricIndex(syncedLines, positionMs);
  }, [syncedLines, positionMs]);

  // Auto-scroll to active line
  useEffect(() => {
    if (activeLineRef.current) {
      activeLineRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [activeIndex]);

  if (!currentTrack) {
    return (
      <div className="flex h-full items-center justify-center text-fg-muted">
        چیزی در حال پخش نیست.
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div>
          <h2 className="text-sm font-medium text-fg">{currentTrack.title}</h2>
          <p className="text-xs text-fg-muted">{currentTrack.artistName}</p>
        </div>
        <div className="flex items-center gap-2">
          {lyrics?.isSynced && lyrics.plainLyrics && (
            <button
              onClick={() => setShowSynced(!showSynced)}
              className="rounded-md border border-border bg-bg-elevated px-2 py-1 text-xs text-fg-muted hover:text-fg"
            >
              {showSynced ? "متنی" : "همگام"}
            </button>
          )}
          <button
            onClick={onClose}
            className="text-fg-muted hover:text-fg"
            aria-label="بستن"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        {isLoading ? (
          <div className="flex h-full items-center justify-center text-fg-muted">
            بارگذاری…
          </div>
        ) : !lyrics || (!lyrics.plainLyrics && !lyrics.syncedLyrics) ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-fg-muted">
            <p className="text-sm">متن ترانه موجود نیست.</p>
            <p className="text-xs text-fg-subtle">برای این آهنگ متنی اضافه نشده است.</p>
          </div>
        ) : showSynced && syncedLines.length > 0 ? (
          <SyncedView lines={syncedLines} activeIndex={activeIndex} lineRef={activeLineRef} />
        ) : lyrics.plainLyrics ? (
          <PlainView text={lyrics.plainLyrics} />
        ) : (
          <SyncedView lines={syncedLines} activeIndex={activeIndex} lineRef={activeLineRef} />
        )}
      </div>
    </div>
  );
}

function SyncedView({
  lines,
  activeIndex,
  lineRef,
}: {
  lines: { timeMs: number; text: string }[];
  activeIndex: number;
  lineRef: React.RefObject<HTMLDivElement | null>;
}) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      {lines.map((line, i) => (
        <div
          key={i}
          ref={i === activeIndex ? lineRef : undefined}
          className={`transition-all duration-300 ${
            i === activeIndex
              ? "text-lg font-semibold text-accent"
              : i < activeIndex
              ? "text-sm text-fg-subtle"
              : "text-sm text-fg-muted"
          }`}
        >
          {line.text}
        </div>
      ))}
    </div>
  );
}

function PlainView({ text }: { text: string }) {
  return (
    <div className="mx-auto max-w-2xl whitespace-pre-wrap text-center text-sm leading-relaxed text-fg">
      {text}
    </div>
  );
}

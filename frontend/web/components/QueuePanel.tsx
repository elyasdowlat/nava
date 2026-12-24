"use client";

import { useState } from "react";
import { usePlayer, formatDuration } from "@/lib/player-store";

/**
 * پنل صف پخش — کشویی از سمت چپ (در RTL از راست).
 * نمایش تمام ترک‌های در صف، حذف از صف، رفتن به ترک فعلی.
 */
export function QueuePanel() {
  const [open, setOpen] = useState(false);
  const { queue, queueIndex, currentTrack, isPlaying, play, togglePlay, next } = usePlayer();

  if (!currentTrack) return null;

  return (
    <>
      {/* دکمه باز کردن پنل */}
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-20 left-4 z-30 rounded-md border border-border bg-bg-elevated px-3 py-1.5 text-xs text-fg-muted hover:text-fg hover:bg-bg-hover"
        title="صف پخش"
      >
        ☰ صف
      </button>

      {/* backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/50"
          onClick={() => setOpen(false)}
        />
      )}

      {/* پنل کشویی */}
      <aside
        className={`fixed inset-y-0 right-0 z-50 w-full max-w-md border-l border-border bg-bg-elevated transition-transform duration-200 ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-border px-4">
          <h2 className="text-sm font-medium text-fg">صف پخش</h2>
          <button
            onClick={() => setOpen(false)}
            className="text-fg-muted hover:text-fg"
            aria-label="بستن"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {queue.length === 0 ? (
            <p className="p-8 text-center text-xs text-fg-muted">صف خالی است.</p>
          ) : (
            queue.map((t, i) => {
              const isCurrent = i === queueIndex;
              return (
                <div
                  key={`${t.id}-${i}`}
                  className={`group flex items-center gap-3 rounded-md px-2 py-2 text-sm hover:bg-bg-hover ${
                    isCurrent ? "bg-bg-hover" : ""
                  }`}
                >
                  <button
                    onClick={() => play(t, queue)}
                    className="flex h-6 w-6 items-center justify-center text-fg-muted hover:text-fg"
                  >
                    {isCurrent ? (isPlaying ? "❚❚" : "▶") : <span className="text-xs">{i + 1}</span>}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className={`truncate ${isCurrent ? "text-accent" : "text-fg"}`}>
                      {t.title}
                    </div>
                    <div className="truncate text-xs text-fg-muted">{t.artistName}</div>
                  </div>
                  <span className="text-xs text-fg-muted">{formatDuration(t.durationMs)}</span>
                </div>
              );
            })
          )}
        </div>

        {/* Footer controls */}
        <div className="border-t border-border p-3">
          <button
            onClick={() => next()}
            className="w-full rounded-md bg-bg-hover px-3 py-2 text-xs text-fg hover:bg-bg-muted"
          >
            ▶ آهنگ بعدی
          </button>
        </div>
      </aside>
    </>
  );
}

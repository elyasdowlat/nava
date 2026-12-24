"use client";

import { useState } from "react";
import { Header } from "./Header";
import { PlayerBar } from "./PlayerBar";
import { QueuePanel } from "./QueuePanel";
import { LyricsPanel } from "./LyricsPanel";
import { AdOverlay } from "./AdOverlay";
import { useAudioSync } from "@/lib/audio-sync";

export function AppShell({ children }: { children: React.ReactNode }) {
  useAudioSync();
  const [showLyrics, setShowLyrics] = useState(false);

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 pb-20">{children}</main>
      <PlayerBar onToggleLyrics={() => setShowLyrics(true)} />

      {/* Panels */}
      <QueuePanel />
      <AdOverlay />
      {showLyrics && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="h-full max-h-[80vh] w-full max-w-lg overflow-hidden rounded-xl border border-border bg-bg-elevated">
            <LyricsPanel onClose={() => setShowLyrics(false)} />
          </div>
        </div>
      )}
    </div>
  );
}

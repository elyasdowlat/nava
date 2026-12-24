"use client";

import { create } from "zustand";
import type { Track, AdInfo } from "./api";

interface PlayerState {
  currentTrack: Track | null;
  queue: Track[];
  queueIndex: number;
  isPlaying: boolean;
  positionMs: number;
  durationMs: number;
  volume: number;
  shuffle: boolean;
  repeat: "off" | "all" | "one";

  // Ad state
  songsSinceLastAd: number;
  currentAd: AdInfo | null;
  isAdPlaying: boolean;
  adPositionMs: number;

  play: (track: Track, queue?: Track[]) => void;
  togglePlay: () => void;
  pause: () => void;
  resume: () => void;
  next: () => void;
  prev: () => void;
  setPosition: (ms: number) => void;
  setVolume: (v: number) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  addToQueue: (track: Track) => void;

  // Ad controls
  startAd: (ad: AdInfo) => void;
  setAdPosition: (ms: number) => void;
  endAd: () => void;
}

// Ad frequency: Free = every 4 songs, Guest = every 2 songs
// Premium users: no ads (checked before calling startAd)
export const AD_THRESHOLD_FREE = 4;
export const AD_THRESHOLD_GUEST = 2;

export const usePlayer = create<PlayerState>((set, get) => ({
  currentTrack: null,
  queue: [],
  queueIndex: -1,
  isPlaying: false,
  positionMs: 0,
  durationMs: 0,
  volume: 0.8,
  shuffle: false,
  repeat: "off",

  songsSinceLastAd: 0,
  currentAd: null,
  isAdPlaying: false,
  adPositionMs: 0,

  play: (track, queue) => {
    const fullQueue = queue ?? [track];
    const idx = fullQueue.findIndex((t) => t.id === track.id);
    set({
      currentTrack: track,
      queue: fullQueue,
      queueIndex: idx < 0 ? 0 : idx,
      isPlaying: true,
      positionMs: 0,
      durationMs: track.durationMs,
    });

    void import("./api").then(({ api }) => {
      api.recordPlayStart(track.id).catch(() => {});
    });
  },

  togglePlay: () => set((s) => ({ isPlaying: !s.isPlaying })),
  pause: () => set({ isPlaying: false }),
  resume: () => set({ isPlaying: true }),

  next: () => {
    const s = get();
    if (s.queue.length === 0) return;
    let nextIdx = s.queueIndex + 1;
    if (s.shuffle) nextIdx = Math.floor(Math.random() * s.queue.length);
    if (nextIdx >= s.queue.length) {
      if (s.repeat === "all") nextIdx = 0;
      else { set({ isPlaying: false, positionMs: 0 }); return; }
    }
    const nextTrack = s.queue[nextIdx];
    if (!nextTrack) return;
    set({
      currentTrack: nextTrack,
      queueIndex: nextIdx,
      isPlaying: true,
      positionMs: 0,
      durationMs: nextTrack.durationMs,
    });
    void import("./api").then(({ api }) => {
      api.recordPlayStart(nextTrack.id).catch(() => {});
    });
  },

  prev: () => {
    const s = get();
    if (s.queue.length === 0) return;
    if (s.positionMs > 3000) { set({ positionMs: 0 }); return; }
    let prevIdx = s.queueIndex - 1;
    if (prevIdx < 0) prevIdx = s.repeat === "all" ? s.queue.length - 1 : 0;
    const prevTrack = s.queue[prevIdx];
    if (!prevTrack) return;
    set({
      currentTrack: prevTrack,
      queueIndex: prevIdx,
      isPlaying: true,
      positionMs: 0,
      durationMs: prevTrack.durationMs,
    });
  },

  setPosition: (ms) => set({ positionMs: ms }),
  setVolume: (v) => set({ volume: Math.max(0, Math.min(1, v)) }),
  toggleShuffle: () => set((s) => ({ shuffle: !s.shuffle })),
  cycleRepeat: () => set((s) => ({
    repeat: s.repeat === "off" ? "all" : s.repeat === "all" ? "one" : "off",
  })),
  addToQueue: (track) => set((s) => ({ queue: [...s.queue, track] })),

  // --- Ad controls ---
  startAd: (ad) => set({
    currentAd: ad,
    isAdPlaying: true,
    adPositionMs: 0,
    isPlaying: false, // موقتاً آهنگ را متوقف کن
  }),

  setAdPosition: (ms) => set({ adPositionMs: ms }),

  endAd: () => {
    const s = get();
    set({
      currentAd: null,
      isAdPlaying: false,
      adPositionMs: 0,
      songsSinceLastAd: 0,
      isPlaying: true, // آهنگ را ادامه بده
    });
  },
}));

export function formatDuration(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

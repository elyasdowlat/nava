"use client";

/**
 * Audio Element Manager — یک singleton برای مدیریت HTML5 <audio>.
 * با player store zustand همگام می‌شود.
 * در صورت خطای بارگذاری صوت (مثلاً فایل نمونه موجود نباشد)، به شبیه‌سازی زمان برمی‌گردد.
 */
import { useEffect, useRef } from "react";
import { usePlayer } from "./player-store";
import { API_BASE_URL, type Track } from "./api";

let audioEl: HTMLAudioElement | null = null;

function getAudioEl(): HTMLAudioElement {
  if (typeof window === "undefined") {
    throw new Error("AudioEl only in browser");
  }
  if (!audioEl) {
    audioEl = new Audio();
    audioEl.preload = "auto";
  }
  return audioEl;
}

/**
 * Hook که Audio Element را به player store متصل می‌کند.
 * باید در یک کامپوننت client (AppShell) mount شود.
 */
export function useAudioSync() {
  const currentTrack = usePlayer((s) => s.currentTrack);
  const isPlaying = usePlayer((s) => s.isPlaying);
  const volume = usePlayer((s) => s.volume);
  const setPosition = usePlayer((s) => s.setPosition);
  const next = usePlayer((s) => s.next);
  const togglePlay = usePlayer((s) => s.togglePlay);
  const setVolume = usePlayer((s) => s.setVolume);
  const simulationTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const usingRealAudio = useRef(false);

  // وقتی ترک تغییر می‌کند، src جدید را set کن
  useEffect(() => {
    if (!currentTrack) {
      if (audioEl) {
        audioEl.pause();
        audioEl.src = "";
      }
      stopSimulation();
      return;
    }

    const el = getAudioEl();
    const src = resolveTrackSrc(currentTrack);
    if (src && src !== el.src) {
      el.src = src;
      el.load();
      usingRealAudio.current = true;
    } else {
      usingRealAudio.current = false;
    }

    // Media Session API — برای lock screen / control center
    if ("mediaSession" in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artistName,
        album: currentTrack.albumTitle,
      });
      navigator.mediaSession.setActionHandler("play", () => togglePlay());
      navigator.mediaSession.setActionHandler("pause", () => togglePlay());
      navigator.mediaSession.setActionHandler("nexttrack", () => next());
      navigator.mediaSession.setActionHandler("previoustrack", () => usePlayer.getState().prev());
    }
  }, [currentTrack, next, togglePlay]);

  // play/pause را با audio element همگام کن
  useEffect(() => {
    if (!currentTrack) return;
    const el = getAudioEl();

    if (isPlaying) {
      if (usingRealAudio.current) {
        el.play().catch(() => {
          // اگر play شکست خورد (مثلاً autoplay policy)، شبیه‌سازی را فعال کن
          startSimulation(setPosition, next, currentTrack);
        });
      } else {
        startSimulation(setPosition, next, currentTrack);
      }
    } else {
      if (usingRealAudio.current) {
        el.pause();
      }
      stopSimulation();
    }
  }, [isPlaying, currentTrack, setPosition, next]);

  // volume را با audio element همگام کن
  useEffect(() => {
    const el = getAudioEl();
    el.volume = volume;
  }, [volume]);

  // event listeners روی audio element
  useEffect(() => {
    if (typeof window === "undefined") return;
    const el = getAudioEl();

    const onTimeUpdate = () => {
      if (usingRealAudio.current && !isNaN(el.currentTime)) {
        setPosition(Math.floor(el.currentTime * 1000));
      }
    };
    const onEnded = () => next();
    const onLoadedMetadata = () => {
      if (usingRealAudio.current && !isNaN(el.duration) && isFinite(el.duration)) {
        // duration را از audio واقعی بگیر
      }
    };
    const onError = () => {
      usingRealAudio.current = false;
      if (usePlayer.getState().isPlaying) {
        startSimulation(setPosition, next, usePlayer.getState().currentTrack);
      }
    };

    el.addEventListener("timeupdate", onTimeUpdate);
    el.addEventListener("ended", onEnded);
    el.addEventListener("loadedmetadata", onLoadedMetadata);
    el.addEventListener("error", onError);

    return () => {
      el.removeEventListener("timeupdate", onTimeUpdate);
      el.removeEventListener("ended", onEnded);
      el.removeEventListener("loadedmetadata", onLoadedMetadata);
      el.removeEventListener("error", onError);
    };
  }, [setPosition, next, isPlaying]);

  function startSimulation(
    setPosition: (ms: number) => void,
    next: () => void,
    track: Track | null
  ) {
    stopSimulation();
    if (!track) return;
    simulationTimer.current = setInterval(() => {
      const s = usePlayer.getState();
      const newPos = s.positionMs + 1000;
      if (newPos >= track.durationMs) {
        next();
      } else {
        setPosition(newPos);
      }
    }, 1000);
  }

  function stopSimulation() {
    if (simulationTimer.current) {
      clearInterval(simulationTimer.current);
      simulationTimer.current = null;
    }
  }
}

function resolveTrackSrc(track: Track): string | null {
  if (!track.previewUrl) return null;
  // اگر URL نسبی است، به API_BASE_URL متصل کن
  if (track.previewUrl.startsWith("/")) {
    return `${API_BASE_URL}${track.previewUrl}`;
  }
  return track.previewUrl;
}

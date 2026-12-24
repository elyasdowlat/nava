/**
 * Audio Manager — expo-av integration.
 * با player store zustand همگام می‌شود.
 * اولویت با فایل‌های دانلودشده (آفلاین) — سپس سرور.
 */
import { useEffect, useRef } from "react";
import { Audio, AVPlaybackStatus } from "expo-av";
import { usePlayer } from "./player-store";
import { API_BASE_URL, type Track } from "./api";
import { getLocalAudioUrl } from "./offline-store";

let soundRef: Audio.Sound | null = null;
let usingRealAudio = false;
let simulationTimer: ReturnType<typeof setInterval> | null = null;

// پیکربندی حالت صوتی برای پخش پس‌زمینه
export async function configureAudioSession() {
  try {
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      staysActiveInBackground: true,
      playsInSilentModeIOS: true,
      shouldDuckAndroid: true,
      playThroughEarpieceAndroid: false,
    });
  } catch {
    // در محیط تست ممکن است در دسترس نباشد
  }
}

async function ensureSound(): Promise<Audio.Sound> {
  if (soundRef) return soundRef;
  const { sound } = await Audio.Sound.createAsync(
    { uri: "" },
    { shouldPlay: false, progressUpdateIntervalMillis: 1000 },
    onPlaybackStatusUpdate
  );
  soundRef = sound;
  return sound;
}

function onPlaybackStatusUpdate(status: AVPlaybackStatus) {
  if (!status.isLoaded) return;
  const store = usePlayer.getState();
  if (typeof status.positionMillis === "number") {
    store.setPosition(status.positionMillis);
  }
  if (status.didJustFinish) {
    store.next();
  }
}

function resolveTrackSrc(track: Track): string | null {
  if (!track.previewUrl) return null;
  if (track.previewUrl.startsWith("/")) {
    return `${API_BASE_URL}${track.previewUrl}`;
  }
  return track.previewUrl;
}

function startSimulation() {
  stopSimulation();
  const track = usePlayer.getState().currentTrack;
  if (!track) return;
  simulationTimer = setInterval(() => {
    const s = usePlayer.getState();
    const newPos = s.positionMs + 1000;
    if (newPos >= track.durationMs) {
      s.next();
    } else {
      s.setPosition(newPos);
    }
  }, 1000);
}

function stopSimulation() {
  if (simulationTimer) {
    clearInterval(simulationTimer);
    simulationTimer = null;
  }
}

/**
 * Hook که audio را به player store متصل می‌کند.
 * باید در root layout mount شود.
 */
export function useAudioSync() {
  const currentTrack = usePlayer((s) => s.currentTrack);
  const isPlaying = usePlayer((s) => s.isPlaying);
  const volume = usePlayer((s) => s.volume);
  const initialized = useRef(false);

  // پیکربندی اولیه audio session
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    void configureAudioSession();
  }, []);

  // وقتی ترک تغییر می‌کند
  useEffect(() => {
    if (!currentTrack) {
      if (soundRef) {
        void soundRef.unloadAsync();
        soundRef = null;
      }
      stopSimulation();
      return;
    }

    const src = resolveTrackSrc(currentTrack);
    (async () => {
      try {
        // اول: بررسی فایل دانلودشده (آفلاین)
        const localUrl = await getLocalAudioUrl(currentTrack.id);
        const playSrc = localUrl ?? src;

        if (!playSrc) throw new Error("no src");
        // unload قبلی
        if (soundRef) {
          await soundRef.unloadAsync();
          soundRef = null;
        }
        const { sound } = await Audio.Sound.createAsync(
          { uri: playSrc },
          { shouldPlay: isPlaying, progressUpdateIntervalMillis: 1000, volume: usePlayer.getState().volume },
          onPlaybackStatusUpdate
        );
        soundRef = sound;
        usingRealAudio = true;
        stopSimulation();
        if (isPlaying) {
          await sound.playAsync();
        }
      } catch {
        // fallback به شبیه‌سازی
        usingRealAudio = false;
        if (isPlaying) startSimulation();
      }
    })();
  }, [currentTrack, isPlaying]);

  // play/pause
  useEffect(() => {
    if (!currentTrack) return;
    if (isPlaying) {
      if (usingRealAudio && soundRef) {
        void soundRef.playAsync();
      } else {
        startSimulation();
      }
    } else {
      if (usingRealAudio && soundRef) {
        void soundRef.pauseAsync();
      }
      stopSimulation();
    }
  }, [isPlaying, currentTrack]);

  // volume
  useEffect(() => {
    if (soundRef) {
      void soundRef.setVolumeAsync(volume);
    }
  }, [volume]);
}

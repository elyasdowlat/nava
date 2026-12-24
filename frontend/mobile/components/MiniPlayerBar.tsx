/**
 * MiniPlayerBar — نوار پخش پایین.
 * در فاز بعدی: صفحهٔ full-screen player با کلیک روی آن.
 */
import React, { useEffect, useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { usePlayer, formatDuration } from "@/lib/player-store";
import { colors } from "@/lib/theme";

export function MiniPlayerBar() {
  const {
    currentTrack,
    isPlaying,
    positionMs,
    durationMs,
    togglePlay,
    next,
    prev,
    setPosition,
  } = usePlayer();
  const [actualPos, setActualPos] = useState(positionMs);

  useEffect(() => {
    setActualPos(positionMs);
  }, [positionMs, currentTrack]);

  useEffect(() => {
    if (!isPlaying || !currentTrack) return;
    const interval = setInterval(() => {
      setActualPos((p) => {
        const nxt = p + 1000;
        if (nxt >= durationMs) {
          void usePlayer.getState().next();
          return 0;
        }
        setPosition(nxt);
        return nxt;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isPlaying, currentTrack, durationMs, setPosition]);

  if (!currentTrack) return null;

  const progress = durationMs > 0 ? (actualPos / durationMs) * 100 : 0;

  return (
    <View style={styles.container}>
      {/* Progress bar */}
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${progress}%` }]} />
      </View>

      <View style={styles.row}>
        <Pressable
          style={styles.info}
          onPress={() => router.push("/player")}
        >
          <View style={styles.cover}>
            <Text style={styles.coverText}>{currentTrack.title.charAt(0)}</Text>
          </View>
          <View style={styles.textCol}>
            <Text style={styles.title} numberOfLines={1}>{currentTrack.title}</Text>
            <Text style={styles.artist} numberOfLines={1}>{currentTrack.artistName}</Text>
          </View>
        </Pressable>

        <View style={styles.controls}>
          <Pressable onPress={prev} style={styles.controlBtn}>
            <Text style={styles.controlText}>{"\u25C0"}</Text>
          </Pressable>
          <Pressable onPress={togglePlay} style={styles.playBtn}>
            <Text style={styles.playIcon}>{isPlaying ? "275A275A" : "25B6"}</Text>
          </Pressable>
          <Pressable onPress={next} style={styles.controlBtn}>
            <Text style={styles.controlText}>{"\u25B6"}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.bgElevated,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  progressBar: {
    height: 2,
    backgroundColor: colors.bgMuted,
  },
  progressFill: {
    height: 2,
    backgroundColor: colors.accent,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  info: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  cover: {
    width: 40,
    height: 40,
    borderRadius: 4,
    backgroundColor: colors.accentStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  coverText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  textCol: {
    flex: 1,
  },
  title: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.fg,
  },
  artist: {
    fontSize: 11,
    color: colors.fgMuted,
    marginTop: 2,
  },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  controlBtn: {
    padding: 8,
  },
  controlText: {
    color: colors.fgMuted,
    fontSize: 14,
  },
  playBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.fg,
    alignItems: "center",
    justifyContent: "center",
  },
  playIcon: {
    color: colors.bg,
    fontSize: 14,
    fontWeight: "bold",
  },
});

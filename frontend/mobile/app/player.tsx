/**
 * Full-screen player — با controls کامل، progress bar، volume، و تب queue.
 */
import React, { useState, useEffect } from "react";
import { View, Text, Pressable, ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { usePlayer, formatDuration } from "@/lib/player-store";
import { colors } from "@/lib/theme";
import { api, parseSyncedLyrics, findActiveLyricIndex } from "@/lib/api";

type Tab = "now-playing" | "queue" | "lyrics";

export default function PlayerScreen() {
  const {
    currentTrack,
    isPlaying,
    positionMs,
    durationMs,
    volume,
    shuffle,
    repeat,
    queue,
    queueIndex,
    togglePlay,
    next,
    prev,
    setPosition,
    setVolume,
    toggleShuffle,
    cycleRepeat,
    play,
  } = usePlayer();
  const [actualPos, setActualPos] = useState(positionMs);
  const [tab, setTab] = useState<Tab>("now-playing");

  useEffect(() => { setActualPos(positionMs); }, [positionMs, currentTrack]);

  useEffect(() => {
    if (!isPlaying || !currentTrack) return;
    const interval = setInterval(() => {
      setActualPos((p) => {
        const nxt = p + 1000;
        if (nxt >= durationMs) { void usePlayer.getState().next(); return 0; }
        setPosition(nxt);
        return nxt;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isPlaying, currentTrack, durationMs, setPosition]);

  if (!currentTrack) {
    return (
      <SafeAreaView style={styles.screen} edges={["top"]}>
        <View style={styles.center}>
          <Text style={styles.muted}>چیزی در حال پخش نیست.</Text>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.link}>→ بازگشت</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const progress = durationMs > 0 ? (actualPos / durationMs) * 100 : 0;

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.closeBtn}>{"\u25BC"}</Text>
        </Pressable>
        <Text style={styles.headerTitle}>در حال پخش</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        <Pressable
          style={[styles.tab, tab === "now-playing" && styles.tabActive]}
          onPress={() => setTab("now-playing")}
        >
          <Text style={[styles.tabText, tab === "now-playing" && styles.tabTextActive]}>
            پخش‌کننده
          </Text>
        </Pressable>
        <Pressable
          style={[styles.tab, tab === "queue" && styles.tabActive]}
          onPress={() => setTab("queue")}
        >
          <Text style={[styles.tabText, tab === "queue" && styles.tabTextActive]}>
            صف ({queue.length})
          </Text>
        </Pressable>
        <Pressable
          style={[styles.tab, tab === "lyrics" && styles.tabActive]}
          onPress={() => setTab("lyrics")}
        >
          <Text style={[styles.tabText, tab === "lyrics" && styles.tabTextActive]}>
            متن
          </Text>
        </Pressable>
      </View>

      {tab === "now-playing" ? (
        <View style={styles.content}>
          <View style={styles.cover}>
            <Text style={styles.coverText}>{currentTrack.title.charAt(0)}</Text>
          </View>
          <Text style={styles.trackTitle}>{currentTrack.title}</Text>
          <Text style={styles.trackArtist}>{currentTrack.artistName}</Text>

          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${progress}%` }]} />
            </View>
            <View style={styles.progressTimes}>
              <Text style={styles.progressTime}>{formatDuration(actualPos)}</Text>
              <Text style={styles.progressTime}>{formatDuration(durationMs)}</Text>
            </View>
          </View>

          <View style={styles.controlsRow}>
            <Pressable onPress={toggleShuffle} style={styles.sideBtn}>
              <Text style={[styles.sideIcon, shuffle && styles.sideIconActive]}>{"\u2AEF"}</Text>
            </Pressable>
            <Pressable onPress={prev} style={styles.controlBtn}>
              <Text style={styles.controlText}>{"\u25C0\u25C0"}</Text>
            </Pressable>
            <Pressable onPress={togglePlay} style={styles.playBtn}>
              <Text style={styles.playIcon}>{isPlaying ? "\u275A\u275A" : "\u25B6"}</Text>
            </Pressable>
            <Pressable onPress={next} style={styles.controlBtn}>
              <Text style={styles.controlText}>{"\u25B6\u25B6"}</Text>
            </Pressable>
            <Pressable onPress={cycleRepeat} style={styles.sideBtn}>
              <Text style={[styles.sideIcon, repeat !== "off" && styles.sideIconActive]}>{"\u21BB"}</Text>
            </Pressable>
          </View>

          <View style={styles.volumeRow}>
            <Text style={styles.volumeIcon}>{"\u{1F507}"}</Text>
            <View style={styles.volumeBar}>
              <View style={[styles.volumeFill, { width: `${volume * 100}%` }]} />
            </View>
          </View>
        </View>
      ) : tab === "lyrics" ? (
        <LyricsView trackId={currentTrack.id} positionMs={actualPos} />
      ) : (
        <ScrollView style={styles.queueScroll}>
          {queue.length === 0 ? (
            <Text style={styles.muted}>صف خالی است.</Text>
          ) : (
            queue.map((t, i) => {
              const isCurrent = i === queueIndex;
              return (
                <Pressable
                  key={`${t.id}-${i}`}
                  style={[styles.queueItem, isCurrent && styles.queueItemActive]}
                  onPress={() => play(t, queue)}
                >
                  <Text style={[styles.queueIndex, isCurrent && styles.queueIndexActive]}>
                    {isCurrent ? (isPlaying ? "\u275A\u275A" : "\u25B6") : `${i + 1}`}
                  </Text>
                  <View style={styles.queueInfo}>
                    <Text style={[styles.queueTitle, isCurrent && styles.queueTitleActive]} numberOfLines={1}>
                      {t.title}
                    </Text>
                    <Text style={styles.queueArtist} numberOfLines={1}>{t.artistName}</Text>
                  </View>
                  <Text style={styles.queueDuration}>{formatDuration(t.durationMs)}</Text>
                </Pressable>
              );
            })
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  muted: { color: colors.fgMuted, fontSize: 14, textAlign: "center", padding: 20 },
  link: { color: colors.accent, fontSize: 13, marginTop: 12 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 12 },
  closeBtn: { color: colors.fgMuted, fontSize: 18 },
  headerTitle: { color: colors.fgMuted, fontSize: 12 },
  tabs: { flexDirection: "row", backgroundColor: colors.bgElevated, marginHorizontal: 16, borderRadius: 8, borderWidth: 1, borderColor: colors.border },
  tab: { flex: 1, paddingVertical: 8, alignItems: "center" },
  tabActive: { backgroundColor: colors.bgHover, borderRadius: 6 },
  tabText: { color: colors.fgMuted, fontSize: 12 },
  tabTextActive: { color: colors.fg, fontWeight: "500" },
  content: { flex: 1, alignItems: "center", paddingHorizontal: 24, paddingBottom: 40 },
  cover: { width: 240, height: 240, borderRadius: 16, backgroundColor: colors.bgMuted, alignItems: "center", justifyContent: "center", marginTop: 16, marginBottom: 24 },
  coverText: { fontSize: 96, fontWeight: "bold", color: colors.accent },
  trackTitle: { fontSize: 22, fontWeight: "bold", color: colors.fg, textAlign: "center" },
  trackArtist: { fontSize: 14, color: colors.fgMuted, marginTop: 6 },
  progressContainer: { width: "100%", marginTop: 24 },
  progressBar: { height: 4, backgroundColor: colors.bgMuted, borderRadius: 2 },
  progressFill: { height: 4, backgroundColor: colors.accent, borderRadius: 2 },
  progressTimes: { flexDirection: "row", justifyContent: "space-between", marginTop: 8 },
  progressTime: { color: colors.fgMuted, fontSize: 11 },
  controlsRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 16, marginTop: 24 },
  sideBtn: { padding: 12 },
  sideIcon: { color: colors.fgMuted, fontSize: 20 },
  sideIconActive: { color: colors.accent },
  controlBtn: { padding: 12 },
  controlText: { color: colors.fg, fontSize: 22 },
  playBtn: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.fg, alignItems: "center", justifyContent: "center" },
  playIcon: { color: colors.bg, fontSize: 22, fontWeight: "bold" },
  volumeRow: { flexDirection: "row", alignItems: "center", width: "100%", marginTop: 24, gap: 8 },
  volumeIcon: { color: colors.fgMuted, fontSize: 14 },
  volumeBar: { flex: 1, height: 3, backgroundColor: colors.bgMuted, borderRadius: 1.5 },
  volumeFill: { height: 3, backgroundColor: colors.accent, borderRadius: 1.5 },
  queueScroll: { flex: 1, padding: 16 },
  queueItem: { flexDirection: "row", alignItems: "center", paddingVertical: 10, paddingHorizontal: 8, gap: 10 },
  queueItemActive: { backgroundColor: colors.bgHover, borderRadius: 6 },
  queueIndex: { color: colors.fgMuted, fontSize: 13, width: 28 },
  queueIndexActive: { color: colors.accent },
  queueInfo: { flex: 1 },
  queueTitle: { color: colors.fg, fontSize: 14 },
  queueTitleActive: { color: colors.accent },
  queueArtist: { color: colors.fgMuted, fontSize: 12, marginTop: 2 },
  queueDuration: { color: colors.fgMuted, fontSize: 12 },
});

// --- Lyrics View Component ---

function LyricsView({ trackId, positionMs }: { trackId: string; positionMs: number }) {
  const { data: lyrics, isLoading } = useQuery({
    queryKey: ["lyrics", trackId],
    queryFn: () => api.getLyrics(trackId),
  });

  const syncedLines = React.useMemo(() => {
    if (!lyrics?.syncedLyrics) return [];
    return parseSyncedLyrics(lyrics.syncedLyrics);
  }, [lyrics]);

  const activeIndex = React.useMemo(() => {
    if (syncedLines.length === 0) return -1;
    return findActiveLyricIndex(syncedLines, positionMs);
  }, [syncedLines, positionMs]);

  if (isLoading) {
    return (
      <View style={lyricsStyles.container}>
        <Text style={lyricsStyles.muted}>بارگذاری متن…</Text>
      </View>
    );
  }

  if (!lyrics || (!lyrics.plainLyrics && !lyrics.syncedLyrics)) {
    return (
      <View style={lyricsStyles.container}>
        <Text style={lyricsStyles.muted}>متن ترانه موجود نیست.</Text>
        <Text style={lyricsStyles.subtle}>برای این آهنگ متنی اضافه نشده است.</Text>
      </View>
    );
  }

  if (syncedLines.length > 0) {
    return (
      <ScrollView style={lyricsStyles.scroll} contentContainerStyle={lyricsStyles.scrollContent}>
        {syncedLines.map((line, i) => (
          <Text
            key={i}
            style={[
              lyricsStyles.line,
              i === activeIndex && lyricsStyles.lineActive,
              i < activeIndex && lyricsStyles.linePast,
            ]}
          >
            {line.text}
          </Text>
        ))}
      </ScrollView>
    );
  }

  // Plain text fallback
  return (
    <ScrollView style={lyricsStyles.scroll} contentContainerStyle={lyricsStyles.scrollContent}>
      <Text style={lyricsStyles.plainText}>{lyrics.plainLyrics}</Text>
    </ScrollView>
  );
}

const lyricsStyles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", padding: 20 },
  muted: { color: colors.fgMuted, fontSize: 14 },
  subtle: { color: colors.fgSubtle, fontSize: 12, marginTop: 8 },
  scroll: { flex: 1 },
  scrollContent: { padding: 24, alignItems: "center" },
  line: { color: colors.fgMuted, fontSize: 14, textAlign: "center", marginVertical: 6 },
  lineActive: { color: colors.accent, fontSize: 18, fontWeight: "bold" },
  linePast: { color: colors.fgSubtle, fontSize: 13 },
  plainText: { color: colors.fg, fontSize: 14, textAlign: "center", lineHeight: 24 },
});

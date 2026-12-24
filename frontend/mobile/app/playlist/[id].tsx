/**
 * صفحهٔ پلی‌لیست — با tracks و قابلیت حذف آیتم.
 */
import React from "react";
import { View, Text, ScrollView, Pressable, ActivityIndicator, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { colors } from "@/lib/theme";
import { MiniPlayerBar } from "@/components/MiniPlayerBar";
import { useAuth } from "@/lib/auth";
import { usePlayer } from "@/lib/player-store";

export default function PlaylistDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const play = usePlayer((s) => s.play);

  const { data: playlist, isLoading, error } = useQuery({
    queryKey: ["playlist-detail", id],
    queryFn: () => api.getPlaylistDetail(id),
    enabled: !!id,
  });

  const removeMutation = useMutation({
    mutationFn: (itemId: string) => api.removePlaylistItem(id, itemId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["playlist-detail", id] }),
  });

  if (isLoading) {
    return (
      <SafeAreaView style={styles.screen} edges={["top"]}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent} />
        </View>
      </SafeAreaView>
    );
  }

  if (error || !playlist) {
    return (
      <SafeAreaView style={styles.screen} edges={["top"]}>
        <View style={styles.center}>
          <Text style={styles.muted}>پلی‌لیست یافت نشد یا خصوصی است.</Text>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.link}>→ بازگشت</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const isOwner = user?.id === playlist.userId;
  const tracks = playlist.items.map((i) => i.track);

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.cover}>
            <Text style={styles.coverText}>♪</Text>
          </View>
          <Text style={styles.playlistType}>
            {playlist.isPublic ? "عمومی" : "خصوصی"}
          </Text>
          <Text style={styles.title}>{playlist.title}</Text>
          {playlist.description ? (
            <Text style={styles.description}>{playlist.description}</Text>
          ) : null}
          <Text style={styles.meta}>
            {playlist.trackCount} ترک • {Math.floor(playlist.totalDurationMs / 60000)} دقیقه
          </Text>
          {tracks.length > 0 && (
            <Pressable style={styles.playBtn} onPress={() => play(tracks[0], tracks)}>
              <Text style={styles.playBtnText}>{"\u25B6"} پخش</Text>
            </Pressable>
          )}
        </View>

        {/* Tracks */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>ترک‌ها</Text>
          {tracks.length > 0 ? (
            <View>
              {playlist.items.map((item, i) => (
                <View key={item.id} style={styles.trackRow}>
                  <Pressable
                    style={styles.trackPlayBtn}
                    onPress={() => play(item.track, tracks)}
                  >
                    <Text style={styles.trackIndex}>{i + 1}</Text>
                  </Pressable>
                  <View style={styles.trackInfo}>
                    <Text style={styles.trackTitle} numberOfLines={1}>{item.track.title}</Text>
                    <Text style={styles.trackArtist} numberOfLines={1}>{item.track.artistName}</Text>
                  </View>
                  <Text style={styles.trackDuration}>
                    {Math.floor(item.track.durationMs / 60000)}:{Math.floor((item.track.durationMs % 60000) / 1000).toString().padStart(2, "0")}
                  </Text>
                  {isOwner && (
                    <Pressable
                      style={styles.removeBtn}
                      onPress={() => removeMutation.mutate(item.id)}
                    >
                      <Text style={styles.removeBtnText}>{"\u2715"}</Text>
                    </Pressable>
                  )}
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.empty}>
              <Text style={styles.muted}>پلی‌لیست خالی است.</Text>
            </View>
          )}
        </View>

        <View style={{ height: 80 }} />
      </ScrollView>
      <MiniPlayerBar />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  muted: { color: colors.fgMuted, fontSize: 14 },
  link: { color: colors.accent, fontSize: 13, marginTop: 12 },
  header: { padding: 20, alignItems: "center" },
  cover: { width: 160, height: 160, borderRadius: 12, backgroundColor: colors.bgMuted, alignItems: "center", justifyContent: "center", marginBottom: 16 },
  coverText: { fontSize: 64, color: colors.accent },
  playlistType: { color: colors.fgMuted, fontSize: 11 },
  title: { fontSize: 24, fontWeight: "bold", color: colors.fg, marginTop: 4, textAlign: "center" },
  description: { color: colors.fgMuted, fontSize: 13, marginTop: 6, textAlign: "center" },
  meta: { color: colors.fgSubtle, fontSize: 12, marginTop: 8 },
  playBtn: { backgroundColor: colors.accentStrong, borderRadius: 999, paddingHorizontal: 24, paddingVertical: 10, marginTop: 16 },
  playBtnText: { color: "#fff", fontSize: 14, fontWeight: "600" },
  section: { padding: 16, paddingTop: 0 },
  sectionTitle: { fontSize: 14, color: colors.fgMuted, marginBottom: 12 },
  trackRow: { flexDirection: "row", alignItems: "center", paddingVertical: 10, paddingHorizontal: 8, gap: 10 },
  trackPlayBtn: { width: 28, alignItems: "center" },
  trackIndex: { color: colors.fgMuted, fontSize: 13 },
  trackInfo: { flex: 1 },
  trackTitle: { color: colors.fg, fontSize: 14 },
  trackArtist: { color: colors.fgMuted, fontSize: 12, marginTop: 2 },
  trackDuration: { color: colors.fgMuted, fontSize: 12 },
  removeBtn: { padding: 8 },
  removeBtnText: { color: colors.fgMuted, fontSize: 14 },
  empty: { backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 24, alignItems: "center" },
});

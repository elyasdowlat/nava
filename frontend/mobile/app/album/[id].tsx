/**
 * صفحهٔ آلبوم — cover + tracks + دکمهٔ پخش.
 */
import React from "react";
import { View, Text, ScrollView, Pressable, ActivityIndicator, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { colors } from "@/lib/theme";
import { TrackList } from "@/components/Cards";
import { MiniPlayerBar } from "@/components/MiniPlayerBar";
import { usePlayer } from "@/lib/player-store";

export default function AlbumScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const play = usePlayer((s) => s.play);

  const { data: album, isLoading, error } = useQuery({
    queryKey: ["album", id],
    queryFn: () => api.getAlbum(id),
    enabled: !!id,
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

  if (error || !album) {
    return (
      <SafeAreaView style={styles.screen} edges={["top"]}>
        <View style={styles.center}>
          <Text style={styles.muted}>آلبوم یافت نشد.</Text>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.link}>→ بازگشت</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.cover}>
            <Text style={styles.coverText}>{album.title.charAt(0)}</Text>
          </View>
          <Text style={styles.albumType}>{album.type}</Text>
          <Text style={styles.albumTitle}>{album.title}</Text>
          <Pressable onPress={() => router.push(`/artist/${album.artistId}`)}>
            <Text style={styles.artistName}>{album.artistName}</Text>
          </Pressable>
          <Text style={styles.albumMeta}>
            {album.trackCount} ترک • {new Date(album.releaseDate).toLocaleDateString("fa-IR")}
          </Text>
          {album.tracks.length > 0 && (
            <Pressable
              style={styles.playBtn}
              onPress={() => play(album.tracks[0], album.tracks)}
            >
              <Text style={styles.playBtnText}>▶ پخش</Text>
            </Pressable>
          )}
        </View>

        {/* Tracks */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>ترک‌ها</Text>
          {album.tracks.length > 0 ? (
            <TrackList tracks={album.tracks} />
          ) : (
            <Text style={styles.muted}>آلبوم خالی است.</Text>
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
  cover: { width: 180, height: 180, borderRadius: 12, backgroundColor: colors.bgMuted, alignItems: "center", justifyContent: "center", marginBottom: 16 },
  coverText: { fontSize: 64, fontWeight: "bold", color: colors.accent },
  albumType: { color: colors.fgMuted, fontSize: 11, textTransform: "uppercase" },
  albumTitle: { fontSize: 24, fontWeight: "bold", color: colors.fg, marginTop: 4, textAlign: "center" },
  artistName: { color: colors.fgMuted, fontSize: 14, marginTop: 4 },
  albumMeta: { color: colors.fgSubtle, fontSize: 12, marginTop: 8 },
  playBtn: { backgroundColor: colors.accentStrong, borderRadius: 999, paddingHorizontal: 24, paddingVertical: 10, marginTop: 16 },
  playBtnText: { color: "#fff", fontSize: 14, fontWeight: "600" },
  section: { padding: 16, paddingTop: 0 },
  sectionTitle: { fontSize: 14, color: colors.fgMuted, marginBottom: 12 },
});

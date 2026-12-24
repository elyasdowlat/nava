/**
 * صفحهٔ هنرمند — bio + top tracks + آلبوم‌ها.
 */
import React from "react";
import { View, Text, ScrollView, Pressable, ActivityIndicator, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { colors } from "@/lib/theme";
import { TrackList, AlbumCard } from "@/components/Cards";
import { MiniPlayerBar } from "@/components/MiniPlayerBar";
import { useAuth } from "@/lib/auth";

export default function ArtistScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const { data: artist, isLoading, error } = useQuery({
    queryKey: ["artist", id],
    queryFn: () => api.getArtist(id),
    enabled: !!id,
  });

  const followQuery = useQuery({
    queryKey: ["is-following-artist", id],
    queryFn: () => api.isFollowing("Artist", id),
    enabled: !!id && isAuthenticated,
  });

  const followMutation = useMutation({
    mutationFn: () => {
      if (followQuery.data?.following) return api.unfollow("Artist", id);
      return api.follow("Artist", id);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["is-following-artist", id] }),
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

  if (error || !artist) {
    return (
      <SafeAreaView style={styles.screen} edges={["top"]}>
        <View style={styles.center}>
          <Text style={styles.muted}>هنرمند یافت نشد.</Text>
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
        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.artistCover}>
            <Text style={styles.artistCoverText}>{artist.name.charAt(0)}</Text>
          </View>
          <Text style={styles.artistName}>{artist.name}</Text>
          <Text style={styles.monthlyListeners}>
            {artist.monthlyListeners.toLocaleString("fa-IR")} شنوندهٔ ماهانه
          </Text>
          {artist.bio ? <Text style={styles.bio}>{artist.bio}</Text> : null}
          {isAuthenticated && (
            <Pressable
              style={[
                styles.followBtn,
                followQuery.data?.following && styles.followBtnActive,
              ]}
              onPress={() => followMutation.mutate()}
              disabled={followMutation.isPending}
            >
              <Text
                style={[
                  styles.followBtnText,
                  followQuery.data?.following && styles.followBtnTextActive,
                ]}
              >
                {followQuery.data?.following ? "✓ دنبال‌شده" : "+ دنبال‌کردن"}
              </Text>
            </Pressable>
          )}
        </View>

        {/* Top tracks */}
        {artist.topTracks.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>محبوب‌ترین‌ها</Text>
            <TrackList tracks={artist.topTracks.slice(0, 5)} />
          </View>
        )}

        {/* Albums */}
        {artist.albums.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>آلبوم‌ها</Text>
            <View style={styles.albumGrid}>
              {artist.albums.map((a) => (
                <View key={a.id} style={styles.albumGridItem}>
                  <AlbumCard album={a} />
                </View>
              ))}
            </View>
          </View>
        )}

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
  hero: { padding: 20, alignItems: "center" },
  artistCover: { width: 120, height: 120, borderRadius: 60, backgroundColor: colors.bgMuted, alignItems: "center", justifyContent: "center", marginBottom: 16 },
  artistCoverText: { fontSize: 48, fontWeight: "bold", color: colors.accent },
  artistName: { fontSize: 24, fontWeight: "bold", color: colors.fg },
  monthlyListeners: { color: colors.fgMuted, fontSize: 13, marginTop: 4 },
  bio: { color: colors.fgSubtle, fontSize: 12, textAlign: "center", marginTop: 12, maxWidth: 320 },
  followBtn: { backgroundColor: colors.accentStrong, borderRadius: 999, paddingHorizontal: 20, paddingVertical: 8, marginTop: 16 },
  followBtnActive: { backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border },
  followBtnText: { color: "#fff", fontSize: 13, fontWeight: "600" },
  followBtnTextActive: { color: colors.fg },
  section: { padding: 16, paddingTop: 0 },
  sectionTitle: { fontSize: 18, fontWeight: "600", color: colors.fg, marginBottom: 12 },
  albumGrid: { flexDirection: "row", flexWrap: "wrap", margin: -4 },
  albumGridItem: { width: "50%" },
});

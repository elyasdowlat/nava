/**
 * خانه — Discover endpoint با curated sections + MiniPlayerBar.
 */
import React, { useState, useEffect } from "react";
import { View, Text, ScrollView, Pressable, StyleSheet, ActivityIndicator, FlatList, TextInput } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { api, API_BASE_URL } from "@/lib/api";
import { colors } from "@/lib/theme";
import { AlbumCard, TrackList } from "@/components/Cards";
import { MiniPlayerBar } from "@/components/MiniPlayerBar";
import { useAuth } from "@/lib/auth";

export default function HomeScreen() {
  const { isAuthenticated } = useAuth();

  const { data: discover, isLoading } = useQuery({
    queryKey: ["discover"],
    queryFn: () => api.getDiscover(12),
  });

  const { data: recent } = useQuery({
    queryKey: ["recently-played-home"],
    queryFn: () => api.getRecentlyPlayed(5),
    enabled: isAuthenticated,
  });

  // V2: توصیه‌های شخصی‌سازی‌شده
  const { data: recommendations } = useQuery({
    queryKey: ["recommendations"],
    queryFn: () => api.getRecommendations(5),
    enabled: isAuthenticated,
  });

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.badge}>
            <View style={styles.badgeDot} />
            <Text style={styles.badgeText}>فاز ۵ — کشف و جستجو</Text>
          </View>
          <Text style={styles.heroTitle}>
            نوا<Text style={styles.heroTitleAccent}>.</Text>
          </Text>
          <Text style={styles.heroTagline}>موسیقی را کشف کن</Text>
          {!isAuthenticated && (
            <View style={styles.heroButtons}>
              <Pressable style={styles.btnPrimary} onPress={() => router.push("/auth/signup")}>
                <Text style={styles.btnPrimaryText}>شروع رایگان</Text>
              </Pressable>
              <Pressable style={styles.btnSecondary} onPress={() => router.push("/auth/login")}>
                <Text style={styles.btnSecondaryText}>ورود</Text>
              </Pressable>
            </View>
          )}
        </View>

        {isLoading ? (
          <View style={styles.loader}>
            <ActivityIndicator color={colors.accent} />
          </View>
        ) : discover ? (
          <>
            {/* Recently played */}
            {isAuthenticated && recent && recent.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>اخیراً پخش‌شده</Text>
                <TrackList tracks={recent} />
              </View>
            )}

            {/* Recommendations (V2) */}
            {isAuthenticated && recommendations && recommendations.tracks.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>پیشنهاد برای تو</Text>
                <Text style={styles.recSubtitle}>{recommendations.basedOn}</Text>
                <TrackList tracks={recommendations.tracks} />
              </View>
            )}

            {/* Genres */}
            {discover.genres.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>ژانرها</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {discover.genres.map((g) => (
                    <Pressable
                      key={g.id}
                      style={styles.chip}
                      onPress={() => router.push({ pathname: "/search", params: { genre: g.slug } })}
                    >
                      <Text style={styles.chipText}>{g.name}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* New releases */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>نوترین‌ها</Text>
              {discover.newReleases.length > 0 ? (
                <View style={styles.grid}>
                  {discover.newReleases.slice(0, 6).map((a) => (
                    <View key={a.id} style={styles.gridItem}>
                      <AlbumCard album={a} />
                    </View>
                  ))}
                </View>
              ) : (
                <Text style={styles.muted}>هنوز آلبومی منتشر نشده.</Text>
              )}
            </View>

            {/* Top tracks */}
            {discover.topTracks.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>محبوب‌ترین‌ها</Text>
                <TrackList tracks={discover.topTracks.slice(0, 5)} />
              </View>
            )}

            {/* Trending albums */}
            {discover.trendingAlbums.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>ترند آلبوم‌ها</Text>
                <View style={styles.grid}>
                  {discover.trendingAlbums.slice(0, 4).map((a) => (
                    <View key={a.id} style={styles.gridItem}>
                      <AlbumCard album={a} />
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Moods */}
            {discover.moods.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>حال‌وهوا</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {discover.moods.map((m) => (
                    <Pressable
                      key={m.id}
                      style={styles.chip}
                      onPress={() => router.push({ pathname: "/search", params: { mood: m.slug } })}
                    >
                      <Text style={styles.chipText}>{m.name}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            )}
          </>
        ) : null}

        <View style={{ height: 80 }} />
      </ScrollView>
      <MiniPlayerBar />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  hero: { padding: 20, backgroundColor: colors.bgElevated, borderBottomWidth: 1, borderBottomColor: colors.border },
  badge: { flexDirection: "row", alignItems: "center", backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, alignSelf: "flex-start", marginBottom: 16, gap: 6 },
  badgeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.success },
  badgeText: { color: colors.fgMuted, fontSize: 11 },
  heroTitle: { fontSize: 40, fontWeight: "bold", color: colors.fg },
  heroTitleAccent: { color: colors.accent },
  heroTagline: { fontSize: 16, color: colors.fgMuted, marginTop: 4 },
  heroButtons: { flexDirection: "row", gap: 8, marginTop: 16 },
  btnPrimary: { backgroundColor: colors.accentStrong, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 10 },
  btnPrimaryText: { color: "#fff", fontSize: 13, fontWeight: "600" },
  btnSecondary: { backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 10 },
  btnSecondaryText: { color: colors.fg, fontSize: 13, fontWeight: "500" },
  loader: { padding: 40 },
  section: { padding: 16, paddingTop: 16 },
  sectionTitle: { fontSize: 18, fontWeight: "600", color: colors.fg, marginBottom: 12 },
  recSubtitle: { color: colors.fgMuted, fontSize: 11, marginBottom: 8 },
  chip: { backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, marginRight: 8 },
  chipText: { color: colors.fgMuted, fontSize: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", margin: -4 },
  gridItem: { width: "50%" },
  muted: { color: colors.fgMuted, fontSize: 13, textAlign: "center", padding: 20 },
});

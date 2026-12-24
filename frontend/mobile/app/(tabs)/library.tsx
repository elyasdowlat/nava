/**
 * کتابخانه — پلی‌لیست‌ها + پسندیده‌ها + اخیراً پخش‌شده.
 */
import React, { useState } from "react";
import { View, Text, ScrollView, Pressable, TextInput, StyleSheet, ActivityIndicator } from "react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { api } from "@/lib/api";
import { colors } from "@/lib/theme";
import { TrackList } from "@/components/Cards";
import { MiniPlayerBar } from "@/components/MiniPlayerBar";
import { useAuth } from "@/lib/auth";

export default function LibraryScreen() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");

  const likedQuery = useQuery({
    queryKey: ["liked-tracks"],
    queryFn: () => api.getLikedTracks(),
    enabled: isAuthenticated,
  });

  const playlistsQuery = useQuery({
    queryKey: ["my-playlists"],
    queryFn: () => api.getMyPlaylists(),
    enabled: isAuthenticated,
  });

  const recentQuery = useQuery({
    queryKey: ["recently-played"],
    queryFn: () => api.getRecentlyPlayed(),
    enabled: isAuthenticated,
  });

  const createPlaylist = useMutation({
    mutationFn: (title: string) => api.createPlaylist(title),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-playlists"] });
      setNewName("");
      setShowCreate(false);
    },
  });

  if (authLoading) {
    return (
      <SafeAreaView style={styles.screen} edges={["top"]}>
        <View style={styles.center}><Text style={styles.muted}>بارگذاری…</Text></View>
      </SafeAreaView>
    );
  }

  if (!isAuthenticated) {
    return (
      <SafeAreaView style={styles.screen} edges={["top"]}>
        <View style={styles.center}>
          <Text style={styles.title}>کتابخانهٔ من</Text>
          <Text style={styles.muted}>برای دیدن کتابخانه وارد شو.</Text>
          <View style={styles.row}>
            <Pressable style={styles.btnPrimary} onPress={() => router.push("/auth/login")}>
              <Text style={styles.btnPrimaryText}>ورود</Text>
            </Pressable>
            <Pressable style={styles.btnSecondary} onPress={() => router.push("/auth/signup")}>
              <Text style={styles.btnSecondaryText}>ثبت‌نام</Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>کتابچهٔ من</Text>
        </View>

        {/* Playlists */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>پلی‌لیست‌ها</Text>
            <Pressable style={styles.btnSmall} onPress={() => setShowCreate(!showCreate)}>
              <Text style={styles.btnSmallText}>+ جدید</Text>
            </Pressable>
          </View>

          {showCreate && (
            <View style={styles.createRow}>
              <TextInput
                style={styles.input}
                placeholder="نام پلی‌لیست"
                placeholderTextColor={colors.fgSubtle}
                value={newName}
                onChangeText={setNewName}
              />
              <Pressable
                style={[styles.btnSmall, !newName && styles.btnDisabled]}
                disabled={!newName}
                onPress={() => createPlaylist.mutate(newName)}
              >
                <Text style={styles.btnSmallText}>ساخت</Text>
              </Pressable>
            </View>
          )}

          {playlistsQuery.isLoading ? (
            <Text style={styles.muted}>بارگذاری…</Text>
          ) : playlistsQuery.data && playlistsQuery.data.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {playlistsQuery.data.map((p) => (
                <Pressable
                  key={p.id}
                  style={styles.playlistCard}
                  onPress={() => router.push(`/album/${p.id}`)}
                >
                  <View style={styles.playlistCover}>
                    <Text style={styles.playlistCoverText}>♪</Text>
                  </View>
                  <Text style={styles.playlistTitle} numberOfLines={1}>{p.title}</Text>
                  <Text style={styles.playlistCount}>{p.trackCount} ترک</Text>
                </Pressable>
              ))}
            </ScrollView>
          ) : (
            <View style={styles.empty}>
              <Text style={styles.muted}>هنوز پلی‌لیستی نساختی.</Text>
            </View>
          )}
        </View>

        {/* Liked tracks */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>پسندیده‌ها</Text>
          {likedQuery.isLoading ? (
            <Text style={styles.muted}>بارگذاری…</Text>
          ) : likedQuery.data && likedQuery.data.length > 0 ? (
            <TrackList tracks={likedQuery.data} />
          ) : (
            <View style={styles.empty}>
              <Text style={styles.muted}>هنوز آهنگی پسند نکرده‌ای.</Text>
            </View>
          )}
        </View>

        {/* Recently played */}
        {recentQuery.data && recentQuery.data.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>اخیراً پخش‌شده</Text>
            <TrackList tracks={recentQuery.data.slice(0, 10)} />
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
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 20 },
  title: { fontSize: 24, fontWeight: "bold", color: colors.fg, marginBottom: 8 },
  muted: { color: colors.fgMuted, fontSize: 13 },
  row: { flexDirection: "row", gap: 8, marginTop: 16 },
  btnPrimary: { backgroundColor: colors.accentStrong, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 10 },
  btnPrimaryText: { color: "#fff", fontSize: 13, fontWeight: "600" },
  btnSecondary: { backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 10 },
  btnSecondaryText: { color: colors.fg, fontSize: 13, fontWeight: "500" },
  header: { padding: 16 },
  section: { padding: 16, paddingTop: 0 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: "600", color: colors.fg, marginBottom: 12 },
  btnSmall: { backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 6 },
  btnSmallText: { color: colors.fg, fontSize: 12, fontWeight: "500" },
  btnDisabled: { opacity: 0.5 },
  createRow: { flexDirection: "row", gap: 8, marginBottom: 12 },
  input: { flex: 1, backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 8, color: colors.fg, fontSize: 13 },
  playlistCard: { width: 120, marginRight: 12 },
  playlistCover: { width: 120, height: 120, borderRadius: 8, backgroundColor: colors.bgMuted, alignItems: "center", justifyContent: "center" },
  playlistCoverText: { fontSize: 36, color: colors.accent },
  playlistTitle: { fontSize: 13, fontWeight: "500", color: colors.fg, marginTop: 6 },
  playlistCount: { fontSize: 11, color: colors.fgMuted, marginTop: 2 },
  empty: { backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 24, alignItems: "center" },
});

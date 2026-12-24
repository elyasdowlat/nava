/**
 * پروفایل عمومی کاربر — V2.
 */
import React from "react";
import { View, Text, ScrollView, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { colors } from "@/lib/theme";
import { MiniPlayerBar } from "@/components/MiniPlayerBar";
import { useAuth } from "@/lib/auth";

export default function UserProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();

  const { data: profile, isLoading } = useQuery({
    queryKey: ["user-profile", id],
    queryFn: () => api.getUserProfile(id),
    enabled: !!id,
  });

  const { data: playlists } = useQuery({
    queryKey: ["user-playlists", id],
    queryFn: () => api.getPublicPlaylists(id),
    enabled: !!id,
  });

  const followQuery = useQuery({
    queryKey: ["is-following-user", id],
    queryFn: () => api.isFollowing("User", id),
    enabled: !!id && !!currentUser,
  });

  const followMutation = useMutation({
    mutationFn: () => {
      if (followQuery.data?.following) return api.unfollow("User", id);
      return api.follow("User", id);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["is-following-user", id] }),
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

  if (!profile) {
    return (
      <SafeAreaView style={styles.screen} edges={["top"]}>
        <View style={styles.center}>
          <Text style={styles.muted}>کاربر یافت نشد.</Text>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.link}>→ بازگشت</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const isSelf = currentUser?.id === profile.id;

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Profile header */}
        <View style={styles.header}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {(profile.displayName ?? profile.username).charAt(0).toUpperCase()}
            </Text>
          </View>
          <Text style={styles.displayName}>{profile.displayName ?? profile.username}</Text>
          <Text style={styles.username}>@{profile.username}</Text>

          <View style={styles.stats}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{profile.followersCount}</Text>
              <Text style={styles.statLabel}>دنبال‌کننده</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{profile.followingCount}</Text>
              <Text style={styles.statLabel}>دنبال‌شده</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{profile.publicPlaylistsCount}</Text>
              <Text style={styles.statLabel}>پلی‌لیست</Text>
            </View>
          </View>

          {!isSelf && currentUser && (
            <Pressable
              style={[styles.followBtn, followQuery.data?.following && styles.followBtnActive]}
              onPress={() => followMutation.mutate()}
              disabled={followMutation.isPending}
            >
              <Text style={[styles.followBtnText, followQuery.data?.following && styles.followBtnTextActive]}>
                {followQuery.data?.following ? "✓ دنبال‌شده" : "+ دنبال‌کردن"}
              </Text>
            </Pressable>
          )}
        </View>

        {/* Public playlists */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>پلی‌لیست‌های عمومی</Text>
          {playlists && playlists.length > 0 ? (
            playlists.map((p) => (
              <Pressable
                key={p.id}
                style={styles.playlistCard}
                onPress={() => router.push(`/playlist/${p.id}`)}
              >
                <View style={styles.playlistCover}>
                  <Text style={styles.playlistCoverText}>{"\u266A"}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.playlistTitle} numberOfLines={1}>{p.title}</Text>
                  <Text style={styles.playlistCount}>{p.trackCount} ترک</Text>
                </View>
              </Pressable>
            ))
          ) : (
            <Text style={styles.muted}>پلی‌لیست عمومی وجود ندارد.</Text>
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
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: colors.accentStrong, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  avatarText: { color: "#fff", fontSize: 32, fontWeight: "bold" },
  displayName: { fontSize: 22, fontWeight: "bold", color: colors.fg },
  username: { color: colors.fgMuted, fontSize: 13, marginTop: 4 },
  stats: { flexDirection: "row", gap: 24, marginTop: 16 },
  statItem: { alignItems: "center" },
  statValue: { color: colors.fg, fontSize: 18, fontWeight: "600" },
  statLabel: { color: colors.fgMuted, fontSize: 11, marginTop: 2 },
  followBtn: { backgroundColor: colors.accentStrong, borderRadius: 999, paddingHorizontal: 24, paddingVertical: 10, marginTop: 16 },
  followBtnActive: { backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border },
  followBtnText: { color: "#fff", fontSize: 13, fontWeight: "600" },
  followBtnTextActive: { color: colors.fg },
  section: { padding: 16, paddingTop: 16 },
  sectionTitle: { fontSize: 18, fontWeight: "600", color: colors.fg, marginBottom: 12 },
  playlistCard: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8 },
  playlistCover: { width: 48, height: 48, borderRadius: 8, backgroundColor: colors.bgMuted, alignItems: "center", justifyContent: "center" },
  playlistCoverText: { fontSize: 24, color: colors.accent },
  playlistTitle: { color: colors.fg, fontSize: 14, fontWeight: "500" },
  playlistCount: { color: colors.fgMuted, fontSize: 12, marginTop: 2 },
});

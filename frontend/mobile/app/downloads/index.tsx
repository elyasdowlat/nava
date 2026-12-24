/**
 * صفحهٔ دانلودهای من — لیست ترک‌های دانلودشده برای پخش آفلاین.
 * فقط برای اعضای Premium.
 */
import React, { useState, useEffect, useCallback } from "react";
import { View, Text, ScrollView, Pressable, StyleSheet, Alert, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { colors } from "@/lib/theme";
import { MiniPlayerBar } from "@/components/MiniPlayerBar";
import { useAuth } from "@/lib/auth";
import { usePlayer } from "@/lib/player-store";
import { getDownloads, removeDownload, getStorageUsage, clearAllDownloads, type DownloadedTrack } from "@/lib/offline-store";

export default function DownloadsScreen() {
  const { isAuthenticated, user } = useAuth();
  const play = usePlayer((s) => s.play);
  const [downloads, setDownloads] = useState<DownloadedTrack[]>([]);
  const [storage, setStorage] = useState({ used: 0, count: 0 });
  const [refreshing, setRefreshing] = useState(false);

  const loadDownloads = useCallback(async () => {
    const dls = await getDownloads();
    setDownloads(dls);
    const usage = await getStorageUsage();
    setStorage(usage);
  }, []);

  useEffect(() => {
    loadDownloads();
  }, [loadDownloads]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadDownloads();
    setRefreshing(false);
  }, [loadDownloads]);

  async function handleRemove(trackId: string, title: string) {
    Alert.alert(
      "حذف دانلود",
      `«${title}» از دانلودها حذف شود؟`,
      [
        { text: "لغو", style: "cancel" },
        {
          text: "حذف",
          style: "destructive",
          onPress: async () => {
            await removeDownload(trackId);
            await loadDownloads();
          },
        },
      ]
    );
  }

  function handleClearAll() {
    Alert.alert(
      "پاک‌کردن همه",
      "تمام دانلودها حذف شوند؟",
      [
        { text: "لغو", style: "cancel" },
        {
          text: "پاک‌کردن",
          style: "destructive",
          onPress: async () => {
            await clearAllDownloads();
            await loadDownloads();
          },
        },
      ]
    );
  }

  if (!isAuthenticated) {
    return (
      <SafeAreaView style={styles.screen} edges={["top"]}>
        <View style={styles.center}>
          <Text style={styles.muted}>برای دسترسی به دانلودها وارد شو.</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!user?.isPremium) {
    return (
      <SafeAreaView style={styles.screen} edges={["top"]}>
        <View style={styles.center}>
          <View style={styles.premiumBadge}>
            <Text style={styles.premiumBadgeText}>Premium</Text>
          </View>
          <Text style={styles.title}>دانلود آفلاین</Text>
          <Text style={styles.muted}>قابلیت دانلود آفلاین فقط برای اعضای Premium.</Text>
          <Text style={styles.subtle}>با ارتقا به Premium، می‌توانی آهنگ‌های دلخواهت را دانلود کنی و بدون اینترنت گوش دهی.</Text>
        </View>
        <MiniPlayerBar />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
      >
        <View style={styles.header}>
          <Text style={styles.title}>دانلودهای من</Text>
          <Text style={styles.storageText}>
            {storage.count} آهنگ • {(storage.used / 1024 / 1024).toFixed(1)} MB
          </Text>
        </View>

        {downloads.length > 0 ? (
          <>
            {downloads.map((d) => (
              <View key={d.trackId} style={styles.trackRow}>
                <Pressable
                  style={styles.trackPlayBtn}
                  onPress={() => play({
                    id: d.trackId,
                    albumId: "",
                    albumTitle: "",
                    artistId: null,
                    artistName: d.artistName,
                    title: d.title,
                    localizedTitle: null,
                    trackNumber: 0,
                    durationMs: d.durationMs,
                    isExplicit: false,
                    previewUrl: d.localUrl,
                    playCount: 0,
                  })}
                >
                  <Text style={styles.downloadIcon}>{"\u2193"}</Text>
                </Pressable>
                <View style={styles.trackInfo}>
                  <Text style={styles.trackTitle} numberOfLines={1}>{d.title}</Text>
                  <Text style={styles.trackArtist} numberOfLines={1}>{d.artistName}</Text>
                </View>
                <Text style={styles.trackSize}>{(d.fileSize / 1024 / 1024).toFixed(1)} MB</Text>
                <Pressable style={styles.removeBtn} onPress={() => handleRemove(d.trackId, d.title)}>
                  <Text style={styles.removeBtnText}>{"\u2715"}</Text>
                </Pressable>
              </View>
            ))}

            <Pressable style={styles.clearAllBtn} onPress={handleClearAll}>
              <Text style={styles.clearAllText}>پاک‌کردن همه</Text>
            </Pressable>
          </>
        ) : (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>هنوز چیزی دانلود نکرده‌ای</Text>
            <Text style={styles.emptyDesc}>آهنگ‌های دلخواهت را از صفحات آلبوم یا هنرمند دانلود کن تا اینجا ظاهر شوند.</Text>
            <Pressable style={styles.browseBtn} onPress={() => router.push("/(tabs)")}>
              <Text style={styles.browseBtnText}>کشف موسیقی</Text>
            </Pressable>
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
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  muted: { color: colors.fgMuted, fontSize: 14, textAlign: "center", marginTop: 8 },
  subtle: { color: colors.fgSubtle, fontSize: 12, textAlign: "center", marginTop: 12, lineHeight: 20 },
  title: { fontSize: 24, fontWeight: "bold", color: colors.fg },
  premiumBadge: { backgroundColor: colors.accentStrong, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4, marginBottom: 16 },
  premiumBadgeText: { color: "#fff", fontSize: 12, fontWeight: "600" },
  header: { padding: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  storageText: { color: colors.fgSubtle, fontSize: 12, marginTop: 4 },
  trackRow: { flexDirection: "row", alignItems: "center", paddingVertical: 10, paddingHorizontal: 16, gap: 10 },
  trackPlayBtn: { width: 32, alignItems: "center" },
  downloadIcon: { color: colors.success, fontSize: 16 },
  trackInfo: { flex: 1 },
  trackTitle: { color: colors.fg, fontSize: 14 },
  trackArtist: { color: colors.fgMuted, fontSize: 12, marginTop: 2 },
  trackSize: { color: colors.fgSubtle, fontSize: 11 },
  removeBtn: { padding: 8 },
  removeBtnText: { color: colors.fgMuted, fontSize: 14 },
  clearAllBtn: { marginHorizontal: 16, marginTop: 16, paddingVertical: 12, alignItems: "center", backgroundColor: colors.danger + "20", borderRadius: 8 },
  clearAllText: { color: colors.danger, fontSize: 13 },
  empty: { alignItems: "center", padding: 32 },
  emptyTitle: { color: colors.fg, fontSize: 16, fontWeight: "600" },
  emptyDesc: { color: colors.fgMuted, fontSize: 12, textAlign: "center", marginTop: 8, lineHeight: 20 },
  browseBtn: { marginTop: 16, backgroundColor: colors.accentStrong, borderRadius: 8, paddingHorizontal: 20, paddingVertical: 10 },
  browseBtnText: { color: "#fff", fontSize: 13, fontWeight: "600" },
});

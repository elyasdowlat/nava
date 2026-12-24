/**
 * پروفایل کاربر.
 */
import React from "react";
import { View, Text, Pressable, ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useAuth } from "@/lib/auth";
import { colors } from "@/lib/theme";
import { MiniPlayerBar } from "@/components/MiniPlayerBar";

export default function ProfileScreen() {
  const { user, isAuthenticated, isLoading, logout } = useAuth();

  if (isLoading) {
    return (
      <SafeAreaView style={styles.screen} edges={["top"]}>
        <View style={styles.center}><Text style={styles.muted}>بارگذاری…</Text></View>
      </SafeAreaView>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <SafeAreaView style={styles.screen} edges={["top"]}>
        <View style={styles.center}>
          <Text style={styles.title}>پروفایل من</Text>
          <Text style={styles.muted}>برای دیدن پروفایل وارد شو.</Text>
          <Pressable style={styles.btnPrimary} onPress={() => router.push("/auth/login")}>
            <Text style={styles.btnPrimaryText}>ورود</Text>
          </Pressable>
        </View>
        <MiniPlayerBar />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {(user.displayName ?? user.username).charAt(0).toUpperCase()}
            </Text>
          </View>
          <Text style={styles.displayName}>{user.displayName ?? user.username}</Text>
          <Text style={styles.username}>@{user.username}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>اطلاعات حساب</Text>
          <View style={styles.card}>
            <Row label="نام کاربری" value={user.username} />
            <Row label="نام نمایشی" value={user.displayName ?? "—"} />
            <Row label="موبایل" value={user.phoneNumber ?? "—"} ltr />
            <Row label="ایمیل" value={user.email ?? "—"} ltr />
            <Row label="زبان" value={user.locale === "fa" ? "فارسی" : "English"} />
            <Row label="نقش" value={user.role === "Admin" ? "مدیر" : "کاربر"} last />
          </View>
        </View>

        {/* Subscription */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>اشتراک</Text>
          <View style={styles.card}>
            <View style={styles.subscriptionRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.subscriptionTier}>
                  {user.isPremium ? "Premium" : "رایگان"}
                </Text>
                {user.subscriptionExpiresAt ? (
                  <Text style={styles.subscriptionExpiry}>
                    اعتبار تا: {new Date(user.subscriptionExpiresAt).toLocaleDateString("fa-IR")}
                  </Text>
                ) : null}
              </View>
              {user.isPremium ? (
                <View style={styles.premiumBadge}>
                  <Text style={styles.premiumBadgeText}>Premium</Text>
                </View>
              ) : null}
            </View>
          </View>
          {user.isPremium ? (
            <Pressable style={styles.downloadsLink} onPress={() => router.push("/downloads")}>
              <Text style={styles.downloadsLinkText}>{"\u2193"} دانلودهای من</Text>
            </Pressable>
          ) : (
            <Text style={styles.premiumHint}>
              با ارتقا به Premium، دانلود آفلاین و پخش بدون اینترنت فعال می‌شود.
            </Text>
          )}
        </View>

        <View style={styles.section}>
          <Pressable style={styles.btnDanger} onPress={() => void logout()}>
            <Text style={styles.btnDangerText}>خروج از حساب</Text>
          </Pressable>
        </View>

        <View style={{ height: 80 }} />
      </ScrollView>
      <MiniPlayerBar />
    </SafeAreaView>
  );
}

function Row({ label, value, ltr, last }: { label: string; value: string; ltr?: boolean; last?: boolean }) {
  return (
    <View style={[styles.row, last && styles.rowLast]}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, ltr && { direction: "ltr" }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 20 },
  title: { fontSize: 24, fontWeight: "bold", color: colors.fg, marginBottom: 8 },
  muted: { color: colors.fgMuted, fontSize: 13, marginBottom: 16 },
  btnPrimary: { backgroundColor: colors.accentStrong, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 10 },
  btnPrimaryText: { color: "#fff", fontSize: 13, fontWeight: "600" },
  header: { padding: 20, alignItems: "center" },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: colors.accentStrong, alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#fff", fontSize: 32, fontWeight: "bold" },
  displayName: { fontSize: 20, fontWeight: "bold", color: colors.fg, marginTop: 12 },
  username: { fontSize: 13, color: colors.fgMuted, marginTop: 4 },
  section: { padding: 16, paddingTop: 0 },
  sectionTitle: { fontSize: 14, color: colors.fgMuted, marginBottom: 12 },
  card: { backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border, borderRadius: 8 },
  row: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  rowLast: { borderBottomWidth: 0 },
  rowLabel: { color: colors.fgMuted, fontSize: 13 },
  rowValue: { color: colors.fg, fontSize: 13 },
  btnDanger: { backgroundColor: colors.danger + "20", borderWidth: 1, borderColor: colors.danger + "50", borderRadius: 8, paddingHorizontal: 16, paddingVertical: 12, alignItems: "center" },
  btnDangerText: { color: colors.danger, fontSize: 13, fontWeight: "500" },
  subscriptionRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  subscriptionTier: { color: colors.fg, fontSize: 16, fontWeight: "600" },
  subscriptionExpiry: { color: colors.fgMuted, fontSize: 11, marginTop: 4 },
  premiumBadge: { backgroundColor: colors.accentStrong, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  premiumBadgeText: { color: "#fff", fontSize: 11, fontWeight: "600" },
  downloadsLink: { marginTop: 8, backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 12, alignItems: "center" },
  downloadsLinkText: { color: colors.accent, fontSize: 13, fontWeight: "500" },
  premiumHint: { color: colors.fgSubtle, fontSize: 11, marginTop: 8, textAlign: "center", lineHeight: 18 },
});

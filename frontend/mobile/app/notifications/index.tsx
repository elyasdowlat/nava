/**
 * اعلان‌ها — V2.
 */
import React from "react";
import { View, Text, ScrollView, Pressable, StyleSheet, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { colors } from "@/lib/theme";
import { MiniPlayerBar } from "@/components/MiniPlayerBar";
import { api } from "@/lib/api";

export default function NotificationsScreen() {
  const queryClient = useQueryClient();

  const { data: notifications, isLoading } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => api.getNotifications(30),
  });

  const markAllRead = useMutation({
    mutationFn: () => api.markAllNotificationsRead(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const markRead = useMutation({
    mutationFn: (id: string) => api.markNotificationRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications"] }),
  });

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>اعلان‌ها</Text>
        {notifications && notifications.some((n) => !n.isRead) && (
          <Pressable style={styles.markAllBtn} onPress={() => markAllRead.mutate()}>
            <Text style={styles.markAllText}>خواندن همه</Text>
          </Pressable>
        )}
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {isLoading ? (
          <Text style={styles.muted}>بارگذاری…</Text>
        ) : notifications && notifications.length > 0 ? (
          notifications.map((n) => (
            <Pressable
              key={n.id}
              style={[styles.notifCard, !n.isRead && styles.notifUnread]}
              onPress={() => !n.isRead && markRead.mutate(n.id)}
            >
              <View style={styles.notifRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.notifTitle}>{n.title}</Text>
                  {n.body ? <Text style={styles.notifBody}>{n.body}</Text> : null}
                  <Text style={styles.notifDate}>
                    {new Date(n.createdAt).toLocaleDateString("fa-IR")}
                  </Text>
                </View>
                {!n.isRead && <View style={styles.unreadDot} />}
              </View>
            </Pressable>
          ))
        ) : (
          <View style={styles.empty}>
            <Text style={styles.muted}>اعلانی موجود نیست.</Text>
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
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  title: { fontSize: 24, fontWeight: "bold", color: colors.fg },
  markAllBtn: { backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 6 },
  markAllText: { color: colors.fg, fontSize: 12 },
  muted: { color: colors.fgMuted, fontSize: 14, textAlign: "center" },
  notifCard: { backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border, borderRadius: 8, marginHorizontal: 16, marginVertical: 4, padding: 14 },
  notifUnread: { borderColor: colors.accent + "50", backgroundColor: colors.accent + "08" },
  notifRow: { flexDirection: "row", alignItems: "flex-start" },
  notifTitle: { color: colors.fg, fontSize: 14, fontWeight: "500" },
  notifBody: { color: colors.fgMuted, fontSize: 12, marginTop: 4 },
  notifDate: { color: colors.fgSubtle, fontSize: 11, marginTop: 6 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent, marginLeft: 8, marginTop: 4 },
  empty: { alignItems: "center", padding: 40 },
});

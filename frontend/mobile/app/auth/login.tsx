/**
 * ورود — تب‌های موبایل و ایمیل.
 */
import React, { useState } from "react";
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useAuth } from "@/lib/auth";
import { colors } from "@/lib/theme";

type Tab = "phone" | "email";

export default function LoginScreen() {
  const { loginWithEmail, loginWithPhone } = useAuth();
  const [tab, setTab] = useState<Tab>("phone");
  const [loading, setLoading] = useState(false);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function handleSubmit() {
    setLoading(true);
    try {
      if (tab === "phone") {
        await loginWithPhone(phone);
        router.replace({ pathname: "/auth/verify", params: { phone } });
      } else {
        await loginWithEmail(email, password);
        router.replace("/(tabs)");
      }
    } catch (err) {
      Alert.alert("خطا", err instanceof Error ? err.message : "خطا در ورود");
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>ورود به نوا</Text>

        <View style={styles.tabs}>
          <Pressable
            style={[styles.tab, tab === "phone" && styles.tabActive]}
            onPress={() => setTab("phone")}
          >
            <Text style={[styles.tabText, tab === "phone" && styles.tabTextActive]}>موبایل</Text>
          </Pressable>
          <Pressable
            style={[styles.tab, tab === "email" && styles.tabActive]}
            onPress={() => setTab("email")}
          >
            <Text style={[styles.tabText, tab === "email" && styles.tabTextActive]}>ایمیل</Text>
          </Pressable>
        </View>

        {tab === "phone" ? (
          <View style={styles.field}>
            <Text style={styles.label}>شماره موبایل</Text>
            <TextInput
              style={styles.input}
              placeholder="09120000000"
              placeholderTextColor={colors.fgSubtle}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad" textAlign="left"
            />
            <Text style={styles.hint}>فرمت: 09xxxxxxxxx</Text>
          </View>
        ) : (
          <>
            <View style={styles.field}>
              <Text style={styles.label}>ایمیل</Text>
              <TextInput
                style={styles.input}
                placeholder="you@example.com"
                placeholderTextColor={colors.fgSubtle}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none" textAlign="left"
              />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>رمز عبور</Text>
              <TextInput
                style={styles.input}
                placeholder="••••••••"
                placeholderTextColor={colors.fgSubtle}
                value={password}
                onChangeText={setPassword}
                secureTextEntry textAlign="left"
              />
            </View>
          </>
        )}

        <Pressable
          style={[styles.btnPrimary, loading && styles.btnDisabled]}
          disabled={loading}
          onPress={handleSubmit}
        >
          <Text style={styles.btnPrimaryText}>
            {loading ? "در حال ارسال…" : tab === "phone" ? "ارسال کد" : "ورود"}
          </Text>
        </Pressable>

        <Pressable onPress={() => router.replace("/auth/signup")}>
          <Text style={styles.linkText}>
            حساب نداری؟ <Text style={styles.linkAccent}>ثبت‌نام کن</Text>
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, flexGrow: 1 },
  title: { fontSize: 24, fontWeight: "bold", color: colors.fg, textAlign: "center", marginBottom: 24 },
  tabs: { flexDirection: "row", backgroundColor: colors.bgElevated, borderRadius: 8, borderWidth: 1, borderColor: colors.border, marginBottom: 24 },
  tab: { flex: 1, paddingVertical: 10, alignItems: "center" },
  tabActive: { backgroundColor: colors.bgHover, borderRadius: 6 },
  tabText: { color: colors.fgMuted, fontSize: 13 },
  tabTextActive: { color: colors.fg, fontWeight: "500" },
  field: { marginBottom: 16 },
  label: { color: colors.fgMuted, fontSize: 12, marginBottom: 6 },
  input: { backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, color: colors.fg, fontSize: 14 },
  hint: { color: colors.fgSubtle, fontSize: 11, marginTop: 4 },
  btnPrimary: { backgroundColor: colors.accentStrong, borderRadius: 8, paddingVertical: 12, alignItems: "center", marginTop: 8 },
  btnDisabled: { opacity: 0.5 },
  btnPrimaryText: { color: "#fff", fontSize: 14, fontWeight: "600" },
  linkText: { color: colors.fgMuted, fontSize: 12, textAlign: "center", marginTop: 16 },
  linkAccent: { color: colors.accent },
});

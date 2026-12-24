/**
 * ثبت‌نام — تب‌های موبایل و ایمیل.
 */
import React, { useState } from "react";
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useAuth } from "@/lib/auth";
import { colors } from "@/lib/theme";

type Tab = "phone" | "email";

export default function SignupScreen() {
  const { registerWithEmail, registerWithPhone } = useAuth();
  const [tab, setTab] = useState<Tab>("phone");
  const [loading, setLoading] = useState(false);
  const [phone, setPhone] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function handleSubmit() {
    setLoading(true);
    try {
      if (tab === "phone") {
        await registerWithPhone(phone, username || undefined, displayName || undefined);
        router.replace({ pathname: "/auth/verify", params: { phone } });
      } else {
        await registerWithEmail(email, password, username || undefined, displayName || undefined);
        router.replace("/(tabs)");
      }
    } catch (err) {
      Alert.alert("خطا", err instanceof Error ? err.message : "خطا در ثبت‌نام");
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>ثبت‌نام در نوا</Text>

        <View style={styles.tabs}>
          <Pressable
            style={[styles.tab, tab === "phone" && styles.tabActive]}
            onPress={() => setTab("phone")}
          >
            <Text style={[styles.tabText, tab === "phone" && styles.tabTextActive]}>موبایل (پیشفرض)</Text>
          </Pressable>
          <Pressable
            style={[styles.tab, tab === "email" && styles.tabActive]}
            onPress={() => setTab("email")}
          >
            <Text style={[styles.tabText, tab === "email" && styles.tabTextActive]}>ایمیل</Text>
          </Pressable>
        </View>

        {tab === "phone" ? (
          <>
            <Field label="شماره موبایل" value={phone} onChange={setPhone} placeholder="09120000000" phone ltr hint="فرمت: 09xxxxxxxxx" />
            <Field label="نام کاربری (اختیاری)" value={username} onChange={setUsername} placeholder="user_name" ltr />
            <Field label="نام نمایشی (اختیاری)" value={displayName} onChange={setDisplayName} />
          </>
        ) : (
          <>
            <Field label="ایمیل" value={email} onChange={setEmail} placeholder="you@example.com" email ltr />
            <Field label="رمز عبور" value={password} onChange={setPassword} placeholder="حداقل ۸ کاراکتر" secure ltr hint="حداقل ۸ کاراکتر، شامل حرف و عدد" />
            <Field label="نام کاربری (اختیاری)" value={username} onChange={setUsername} placeholder="user_name" ltr />
            <Field label="نام نمایشی (اختیاری)" value={displayName} onChange={setDisplayName} />
          </>
        )}

        <Pressable
          style={[styles.btnPrimary, loading && styles.btnDisabled]}
          disabled={loading}
          onPress={handleSubmit}
        >
          <Text style={styles.btnPrimaryText}>
            {loading ? "در حال ارسال…" : tab === "phone" ? "ارسال کد تأیید" : "ثبت‌نام"}
          </Text>
        </Pressable>

        <Pressable onPress={() => router.replace("/auth/login")}>
          <Text style={styles.linkText}>
            حساب داری؟ <Text style={styles.linkAccent}>وارد شو</Text>
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function Field({
  label, value, onChange, placeholder, phone, email, secure, ltr, hint,
}: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string;
  phone?: boolean; email?: boolean; secure?: boolean; ltr?: boolean; hint?: string;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        placeholder={placeholder}
        placeholderTextColor={colors.fgSubtle}
        value={value}
        onChangeText={onChange}
        keyboardType={phone ? "phone-pad" : email ? "email-address" : "default"}
        autoCapitalize={email ? "none" : "sentences"}
        secureTextEntry={secure} textAlign="left"
      />
      {hint && <Text style={styles.hint}>{hint}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, flexGrow: 1 },
  title: { fontSize: 24, fontWeight: "bold", color: colors.fg, textAlign: "center", marginBottom: 24 },
  tabs: { flexDirection: "row", backgroundColor: colors.bgElevated, borderRadius: 8, borderWidth: 1, borderColor: colors.border, marginBottom: 24 },
  tab: { flex: 1, paddingVertical: 10, alignItems: "center" },
  tabActive: { backgroundColor: colors.bgHover, borderRadius: 6 },
  tabText: { color: colors.fgMuted, fontSize: 12 },
  tabTextActive: { color: colors.fg, fontWeight: "500" },
  field: { marginBottom: 14 },
  label: { color: colors.fgMuted, fontSize: 12, marginBottom: 6 },
  input: { backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, color: colors.fg, fontSize: 14 },
  hint: { color: colors.fgSubtle, fontSize: 11, marginTop: 4 },
  btnPrimary: { backgroundColor: colors.accentStrong, borderRadius: 8, paddingVertical: 12, alignItems: "center", marginTop: 8 },
  btnDisabled: { opacity: 0.5 },
  btnPrimaryText: { color: "#fff", fontSize: 14, fontWeight: "600" },
  linkText: { color: colors.fgMuted, fontSize: 12, textAlign: "center", marginTop: 16 },
  linkAccent: { color: colors.accent },
});

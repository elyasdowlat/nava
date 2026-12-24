/**
 * تأیید OTP.
 */
import React, { useState } from "react";
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { useAuth } from "@/lib/auth";
import { colors } from "@/lib/theme";

export default function VerifyScreen() {
  const params = useLocalSearchParams<{ phone: string }>();
  const phone = params.phone ?? "";
  const { verifyOtp } = useAuth();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    setLoading(true);
    try {
      await verifyOtp(phone, code);
      router.replace("/(tabs)");
    } catch (err) {
      Alert.alert("خطا", err instanceof Error ? err.message : "کد نادرست یا منقضی شده");
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>تأیید کد</Text>
        <Text style={styles.subtitle}>
          کد ۶ رقمی ارسال‌شده به {phone || "شمارهٔ شما"} را وارد کن
        </Text>

        <View style={styles.field}>
          <Text style={styles.label}>کد تأیید</Text>
          <TextInput
            style={styles.codeInput}
            placeholder="123456"
            placeholderTextColor={colors.fgSubtle}
            value={code}
            onChangeText={setCode}
            keyboardType="number-pad"
            maxLength={6} textAlign="left"
            autoFocus
          />
        </View>

        <Pressable
          style={[styles.btnPrimary, loading && styles.btnDisabled]}
          disabled={loading}
          onPress={handleSubmit}
        >
          <Text style={styles.btnPrimaryText}>
            {loading ? "در حال تأیید…" : "تأیید و ورود"}
          </Text>
        </Pressable>

        <Text style={styles.hint}>
          در محیط توسعه، کد در لاگ سرور چاپ می‌شود.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, flexGrow: 1 },
  title: { fontSize: 24, fontWeight: "bold", color: colors.fg, textAlign: "center", marginBottom: 8 },
  subtitle: { color: colors.fgMuted, fontSize: 13, textAlign: "center", marginBottom: 24 },
  field: { marginBottom: 16 },
  label: { color: colors.fgMuted, fontSize: 12, marginBottom: 6 },
  codeInput: { backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 14, color: colors.fg, fontSize: 22, letterSpacing: 8, textAlign: "center" },
  btnPrimary: { backgroundColor: colors.accentStrong, borderRadius: 8, paddingVertical: 12, alignItems: "center", marginTop: 8 },
  btnDisabled: { opacity: 0.5 },
  btnPrimaryText: { color: "#fff", fontSize: 14, fontWeight: "600" },
  hint: { color: colors.fgSubtle, fontSize: 11, textAlign: "center", marginTop: 16 },
});

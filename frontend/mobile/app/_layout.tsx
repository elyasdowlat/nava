/**
 * Root layout — Providers + expo-router Stack + Audio sync.
 */
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Providers } from "@/lib/providers";
import { useAudioSync } from "@/lib/audio-sync";
import { AdOverlay } from "@/components/AdOverlay";

function AudioSyncWrapper() {
  useAudioSync();
  return null;
}

export default function RootLayout() {
  return (
    <Providers>
      <AudioSyncWrapper />
      <AdOverlay />
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: "#0b0d12" },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="auth/login" options={{ headerShown: false }} />
        <Stack.Screen name="auth/signup" options={{ headerShown: false }} />
        <Stack.Screen name="auth/verify" options={{ headerShown: false }} />
        <Stack.Screen name="album/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="artist/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="playlist/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="downloads/index" options={{ headerShown: false }} />
        <Stack.Screen name="notifications/index" options={{ headerShown: false }} />
        <Stack.Screen name="user/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="player" options={{ presentation: "modal", headerShown: false }} />
      </Stack>
    </Providers>
  );
}

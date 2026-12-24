/**
 * AdOverlay — نمایش تبلیغ غیرقابل‌پرش با countdown در موبایل.
 * کاربران Premium تبلیغ نمی‌بینند.
 */
import React, { useEffect, useState } from "react";
import { View, Text, Modal, StyleSheet } from "react-native";
import { usePlayer, formatDuration, AD_THRESHOLD_FREE, AD_THRESHOLD_GUEST } from "@/lib/player-store";
import { api } from "@/lib/api";
import { colors } from "@/lib/theme";
import { useAuth } from "@/lib/auth";

export function AdOverlay() {
  const {
    currentAd,
    isAdPlaying,
    adPositionMs,
    songsSinceLastAd,
    currentTrack,
    startAd,
    setAdPosition,
    endAd,
  } = usePlayer();

  const { user, isAuthenticated } = useAuth();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (!currentTrack || isAdPlaying || checked) return;
    if (isAuthenticated && user?.isPremium) {
      setChecked(true);
      return;
    }

    const threshold = isAuthenticated ? AD_THRESHOLD_FREE : AD_THRESHOLD_GUEST;
    const newCount = songsSinceLastAd + 1;

    if (newCount >= threshold) {
      (async () => {
        try {
          const { ad, hasAd } = await api.getNextAd();
          if (hasAd && ad) {
            startAd(ad);
          }
        } catch {}
      })();
    }
    setChecked(true);
  }, [currentTrack, isAdPlaying, checked, songsSinceLastAd, isAuthenticated, user, startAd]);

  useEffect(() => {
    setChecked(false);
  }, [currentTrack?.id]);

  useEffect(() => {
    if (!isAdPlaying || !currentAd) return;
    const interval = setInterval(() => {
      const newPos = adPositionMs + 1000;
      if (newPos >= currentAd.durationMs) {
        api.recordAdImpression(currentAd.id, true).catch(() => {});
        endAd();
      } else {
        setAdPosition(newPos);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [isAdPlaying, currentAd, adPositionMs, setAdPosition, endAd]);

  if (!isAdPlaying || !currentAd) return null;

  const remainingSec = Math.ceil((currentAd.durationMs - adPositionMs) / 1000);
  const progress = (adPositionMs / currentAd.durationMs) * 100;

  return (
    <Modal visible transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>تبلیغ — قابل‌پرش نیست</Text>
          </View>

          <Text style={styles.sponsor}>{currentAd.sponsorName}</Text>
          <Text style={styles.title}>{currentAd.title}</Text>

          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${progress}%` }]} />
            </View>
            <Text style={styles.countdown}>{remainingSec} ثانیه تا پایان</Text>
          </View>

          <Text style={styles.cta}>با ارتقا به Premium، بدون تبلیغ گوش دهید</Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.9)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  card: {
    backgroundColor: colors.bgElevated,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 24,
    width: "100%",
    maxWidth: 360,
    alignItems: "center",
  },
  badge: {
    backgroundColor: colors.warning + "20",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginBottom: 16,
  },
  badgeText: {
    color: colors.warning,
    fontSize: 11,
  },
  sponsor: {
    color: colors.fgSubtle,
    fontSize: 12,
    marginBottom: 4,
  },
  title: {
    color: colors.fg,
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
    marginBottom: 24,
  },
  progressContainer: {
    width: "100%",
    marginBottom: 16,
  },
  progressBar: {
    height: 3,
    backgroundColor: colors.bgMuted,
    borderRadius: 1.5,
  },
  progressFill: {
    height: 3,
    backgroundColor: colors.warning,
    borderRadius: 1.5,
  },
  countdown: {
    color: colors.fgMuted,
    fontSize: 11,
    textAlign: "center",
    marginTop: 8,
  },
  cta: {
    color: colors.fgSubtle,
    fontSize: 11,
    textAlign: "center",
  },
});

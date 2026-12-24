"use client";

import { useEffect, useState } from "react";
import { usePlayer, formatDuration, AD_THRESHOLD_FREE, AD_THRESHOLD_GUEST } from "@/lib/player-store";
import { api, API_BASE_URL } from "@/lib/api";
import { useAuth } from "@/lib/auth";

/**
 * AdOverlay — نمایش تبلیغ غیرقابل‌پرش با countdown.
 * کاربران Premium تبلیغ نمی‌بینند.
 * Free: هر ۴ آهنگ، Guest: هر ۲ آهنگ.
 */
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

  // وقتی آهنگ جدیدی شروع می‌شود، بررسی کن آیا تبلیغ نیاز است
  useEffect(() => {
    if (!currentTrack || isAdPlaying || checked) return;
    if (isAuthenticated && user?.isPremium) {
      setChecked(true);
      return; // Premium: no ads
    }

    const threshold = isAuthenticated ? AD_THRESHOLD_FREE : AD_THRESHOLD_GUEST;
    const newCount = songsSinceLastAd + 1;

    if (newCount >= threshold) {
      // تبلیغ بعدی را fetch کن
      (async () => {
        try {
          const { ad, hasAd } = await api.getNextAd();
          if (hasAd && ad) {
            startAd(ad);
          }
        } catch {
          // ignore
        }
      })();
    }

    setChecked(true);
  }, [currentTrack, isAdPlaying, checked, songsSinceLastAd, isAuthenticated, user, startAd]);

  // وقتی currentTrack تغییر کرد، checked را reset کن
  useEffect(() => {
    setChecked(false);
  }, [currentTrack?.id]);

  // شمارش معکوس تبلیغ
  useEffect(() => {
    if (!isAdPlaying || !currentAd) return;

    const interval = setInterval(() => {
      const newPos = adPositionMs + 1000;
      if (newPos >= currentAd.durationMs) {
        // تبلیغ تمام شد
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
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4">
      <div className="w-full max-w-md rounded-xl border border-border bg-bg-elevated p-6 text-center">
        {/* Badge */}
        <div className="mb-4 inline-block rounded-full bg-warning/20 px-3 py-1 text-xs text-warning">
          تبلیغ — قابل‌پرش نیست
        </div>

        {/* Sponsor */}
        <p className="mb-2 text-xs text-fg-subtle">اسپانسر: {currentAd.sponsorName}</p>

        {/* Title */}
        <h2 className="mb-6 text-lg font-semibold text-fg">{currentAd.title}</h2>

        {/* Audio indicator */}
        <div className="mb-6 flex items-center justify-center gap-2 text-accent">
          <span className="text-3xl">♪</span>
        </div>

        {/* Progress bar */}
        <div className="mb-4">
          <div className="h-1 overflow-hidden rounded-full bg-bg-muted">
            <div
              className="h-full rounded-full bg-warning transition-all duration-1000"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-fg-muted">
            {remainingSec} ثانیه تا پایان
          </p>
        </div>

        {/* CTA */}
        <p className="text-xs text-fg-subtle">
          با ارتقا به Premium، بدون تبلیغ گوش دهید
        </p>
      </div>
    </div>
  );
}

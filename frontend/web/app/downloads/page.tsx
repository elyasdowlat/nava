"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/Button";

export default function DownloadsPage() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();

  const downloadsQuery = useQuery({
    queryKey: ["downloads"],
    queryFn: () => api.getDownloadsList(),
    enabled: !!user?.isPremium,
  });

  if (authLoading) {
    return <div className="container-app py-20 text-center text-fg-muted">بارگذاری…</div>;
  }

  if (!isAuthenticated) {
    return (
      <div className="container-app py-20 text-center">
        <h1 className="mb-4 text-2xl font-bold text-fg">دانلودهای من</h1>
        <p className="mb-6 text-sm text-fg-muted">برای دسترسی به دانلودها وارد شو.</p>
        <Link href="/auth/login" className="rounded-md bg-accent-strong px-4 py-2 text-sm font-medium text-white">
          ورود
        </Link>
      </div>
    );
  }

  if (!user?.isPremium) {
    return (
      <div className="container-app py-20 text-center">
        <div className="mx-auto max-w-md">
          <span className="inline-block rounded-full bg-accent-strong px-3 py-1 text-xs font-semibold text-white mb-4">
            Premium
          </span>
          <h1 className="mb-4 text-2xl font-bold text-fg">دانلود آفلاین</h1>
          <p className="mb-2 text-sm text-fg-muted">
            قابلیت دانلود آفلاین فقط برای اعضای Premium.
          </p>
          <p className="mb-6 text-xs text-fg-subtle">
            با ارتقا به Premium، می‌توانی آهنگ‌های دلخواهت را دانلود کنی و بدون اینترنت
            (مثلاً در رانندگی یا سفر) به موسیقی گوش دهی.
          </p>
          <Button>ارتقا به Premium</Button>
        </div>
      </div>
    );
  }

  const downloads = downloadsQuery.data?.downloads ?? [];

  return (
    <div className="container-app py-6 md:py-10">
      <h1 className="mb-2 text-2xl md:text-3xl font-bold text-fg">دانلودهای من</h1>
      <p className="mb-6 text-sm text-fg-muted">
        {downloadsQuery.data?.count ?? 0} آهنگ دانلودشده — قابل‌پخش بدون اینترنت
      </p>

      {downloadsQuery.isLoading ? (
        <p className="text-sm text-fg-muted">بارگذاری…</p>
      ) : downloads.length > 0 ? (
        <div className="rounded-lg border border-border bg-bg-elevated p-4">
          <div className="flex flex-col gap-2">
            {downloads.map((d: any) => (
              <div key={d.id} className="flex items-center gap-3 rounded-md px-2 py-2 hover:bg-bg-hover">
                <span className="text-success">↓</span>
                <div className="flex-1 min-w-0">
                  <div className="truncate text-sm text-fg">{d.title}</div>
                  <div className="truncate text-xs text-fg-muted">{d.artistName}</div>
                </div>
                <span className="text-xs text-fg-subtle">
                  {Math.floor(d.durationMs / 60000)}:{Math.floor((d.durationMs % 60000) / 1000).toString().padStart(2, "0")}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-md border border-border bg-bg-elevated p-8 text-center">
          <p className="text-sm text-fg-muted mb-2">هنوز چیزی دانلود نکرده‌ای.</p>
          <p className="text-xs text-fg-subtle mb-4">
            آهنگ‌های دلخواهت را از صفحات آلبوم یا هنرمند دانلود کن.
          </p>
          <Link
            href="/"
            className="inline-block rounded-md bg-accent-strong px-4 py-2 text-sm font-medium text-white"
          >
            کشف موسیقی
          </Link>
        </div>
      )}

      <Link
        href="/library"
        className="mt-6 inline-block rounded-md border border-border bg-bg-elevated px-4 py-2 text-sm hover:bg-bg-hover"
      >
        → بازگشت به کتابخانه
      </Link>
    </div>
  );
}

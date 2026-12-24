"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/Button";

export default function MePage() {
  const { user, isAuthenticated, isLoading, logout } = useAuth();

  if (isLoading) {
    return <div className="container-app py-20 text-center text-fg-muted">بارگذاری…</div>;
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="container-app py-20 text-center">
        <h1 className="mb-4 text-2xl font-bold text-fg">پروفایل من</h1>
        <p className="mb-6 text-sm text-fg-muted">برای دیدن پروفایل وارد شو.</p>
        <Link href="/auth/login" className="rounded-md bg-accent-strong px-4 py-2 text-sm font-medium text-white">
          ورود
        </Link>
      </div>
    );
  }

  return (
    <div className="container-app py-6 md:py-10">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 flex items-center gap-4">
          <div className="h-20 w-20 overflow-hidden rounded-full bg-gradient-to-br from-accent/30 to-accent-strong/20">
            <div className="flex h-full w-full items-center justify-center text-2xl font-bold text-accent">
              {(user.displayName ?? user.username).charAt(0).toUpperCase()}
            </div>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-fg">{user.displayName ?? user.username}</h1>
            <p className="text-sm text-fg-muted">@{user.username}</p>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-bg-elevated p-6">
          <h2 className="mb-4 text-sm font-medium text-fg-muted">اطلاعات حساب</h2>
          <dl className="grid grid-cols-2 gap-y-3 text-sm">
            <dt className="text-fg-muted">نام کاربری</dt>
            <dd className="text-fg">{user.username}</dd>

            <dt className="text-fg-muted">نام نمایشی</dt>
            <dd className="text-fg">{user.displayName ?? "—"}</dd>

            <dt className="text-fg-muted">موبایل</dt>
            <dd className="text-fg" dir="ltr">{user.phoneNumber ?? "—"}</dd>

            <dt className="text-fg-muted">ایمیل</dt>
            <dd className="text-fg" dir="ltr">{user.email ?? "—"}</dd>

            <dt className="text-fg-muted">زبان</dt>
            <dd className="text-fg">{user.locale === "fa" ? "فارسی" : "English"}</dd>

            <dt className="text-fg-muted">نقش</dt>
            <dd className="text-fg">{user.role === "Admin" ? "مدیر" : "کاربر"}</dd>
          </dl>
        </div>

        {/* Subscription */}
        <div className="mt-4 rounded-lg border border-border bg-bg-elevated p-6">
          <h2 className="mb-4 text-sm font-medium text-fg-muted">اشتراک</h2>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-base font-semibold text-fg">
                {user.isPremium ? "Premium" : "رایگان"}
              </p>
              {user.subscriptionExpiresAt && (
                <p className="text-xs text-fg-muted mt-1">
                  اعتبار تا: {new Date(user.subscriptionExpiresAt).toLocaleDateString("fa-IR")}
                </p>
              )}
            </div>
            {user.isPremium && (
              <span className="rounded-full bg-accent-strong px-3 py-1 text-xs font-semibold text-white">
                Premium
              </span>
            )}
          </div>
          {user.isPremium ? (
            <Link
              href="/downloads"
              className="mt-4 inline-block rounded-md border border-border bg-bg px-4 py-2 text-sm text-accent hover:bg-bg-hover"
            >
              ↓ دانلودهای من
            </Link>
          ) : (
            <p className="mt-4 text-xs text-fg-subtle">
              با ارتقا به Premium، دانلود آفلاین و پخش بدون اینترنت فعال می‌شود.
            </p>
          )}
        </div>

        <div className="mt-6 flex gap-3">
          <Link
            href="/me/settings"
            className="rounded-md border border-border bg-bg-elevated px-4 py-2 text-sm font-medium text-fg hover:bg-bg-hover"
          >
            تنظیمات
          </Link>
          <Button variant="danger" onClick={() => void logout()}>
            خروج از حساب
          </Button>
        </div>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth";

export default function SettingsPage() {
  const { user } = useAuth();

  return (
    <div className="container-app py-6 md:py-10">
      <div className="mx-auto max-w-2xl">
        <Link href="/me" className="mb-4 inline-block text-xs text-fg-muted hover:text-fg">
          → بازگشت به پروفایل
        </Link>
        <h1 className="mb-6 text-2xl font-bold text-fg">تنظیمات</h1>

        <div className="rounded-lg border border-border bg-bg-elevated p-6 mb-4">
          <h2 className="mb-3 text-sm font-medium text-fg-muted">زبان رابط</h2>
          <div className="flex gap-2">
            <button
              className={`rounded-md border px-4 py-2 text-sm ${
                user?.locale === "fa"
                  ? "border-accent text-accent"
                  : "border-border text-fg-muted"
              }`}
            >
              فارسی (فعال)
            </button>
            <button
              disabled
              className="rounded-md border border-border px-4 py-2 text-sm text-fg-subtle cursor-not-allowed"
              title="در فاز بعدی فعال می‌شود"
            >
              English (به‌زودی)
            </button>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-bg-elevated p-6 mb-4">
          <h2 className="mb-3 text-sm font-medium text-fg-muted">پوسته</h2>
          <div className="flex gap-2">
            <button
              className={`rounded-md border px-4 py-2 text-sm ${
                user?.theme === "dark"
                  ? "border-accent text-accent"
                  : "border-border text-fg-muted"
              }`}
            >
              تیره (فعال)
            </button>
            <button
              disabled
              className="rounded-md border border-border px-4 py-2 text-sm text-fg-subtle cursor-not-allowed"
              title="در فاز بعدی فعال می‌شود"
            >
              روشن (به‌زودی)
            </button>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-bg-elevated p-6">
          <h2 className="mb-3 text-sm font-medium text-fg-muted">حریم خصوصی</h2>
          <p className="text-xs text-fg-subtle">
            شماره موبایل و ایمیل شما هرگز در پروفایل عمومی نمایش داده نمی‌شوند.
            دادهٔ پخش فقط در سطح کاربر قابل‌مشاهده است.
          </p>
        </div>
      </div>
    </div>
  );
}

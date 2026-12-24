"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

type Tab = "phone" | "email";

export default function SignupPage() {
  const router = useRouter();
  const { registerWithEmail, registerWithPhone } = useAuth();
  const [tab, setTab] = useState<Tab>("phone");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [phone, setPhone] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (tab === "phone") {
        const result = await registerWithPhone(phone, username || undefined, displayName || undefined);
        if (result.otpRequired) {
          router.push(`/auth/verify?phone=${encodeURIComponent(phone)}`);
        }
      } else {
        await registerWithEmail(email, password, username || undefined, displayName || undefined);
        router.push("/");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطا در ثبت‌نام");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-xl border border-border bg-bg-elevated p-6 md:p-8">
        <h1 className="mb-6 text-center text-2xl font-bold text-fg">ثبت‌نام در نوا</h1>

        <div className="mb-6 flex rounded-md border border-border bg-bg p-1">
          <button
            onClick={() => setTab("phone")}
            className={`flex-1 rounded px-3 py-2 text-sm transition ${
              tab === "phone" ? "bg-bg-hover text-fg" : "text-fg-muted"
            }`}
          >
            موبایل (پیشفرض)
          </button>
          <button
            onClick={() => setTab("email")}
            className={`flex-1 rounded px-3 py-2 text-sm transition ${
              tab === "email" ? "bg-bg-hover text-fg" : "text-fg-muted"
            }`}
          >
            ایمیل
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {tab === "phone" ? (
            <>
              <Input
                label="شماره موبایل"
                name="phone"
                type="tel"
                placeholder="09120000000"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                pattern="^09\d{9}$"
                dir="ltr"
                hint="فرمت: 09xxxxxxxxx"
              />
              <Input
                label="نام کاربری (اختیاری)"
                name="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="user_name"
                dir="ltr"
              />
              <Input
                label="نام نمایشی (اختیاری)"
                name="displayName"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </>
          ) : (
            <>
              <Input
                label="ایمیل"
                name="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                dir="ltr"
              />
              <Input
                label="رمز عبور"
                name="password"
                type="password"
                placeholder="حداقل ۸ کاراکتر"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                dir="ltr"
                hint="حداقل ۸ کاراکتر، شامل حرف و عدد"
              />
              <Input
                label="نام کاربری (اختیاری)"
                name="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="user_name"
                dir="ltr"
              />
              <Input
                label="نام نمایشی (اختیاری)"
                name="displayName"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </>
          )}

          {error && (
            <div className="rounded-md border border-danger/30 bg-danger/10 p-3 text-xs text-danger">
              {error}
            </div>
          )}

          <Button type="submit" loading={loading} className="mt-2">
            {tab === "phone" ? "ارسال کد تأیید" : "ثبت‌نام"}
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-fg-muted">
          حساب داری؟{" "}
          <Link href="/auth/login" className="text-accent hover:underline">
            وارد شو
          </Link>
        </p>
      </div>
    </div>
  );
}

"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

function VerifyForm() {
  const router = useRouter();
  const params = useSearchParams();
  const phone = params.get("phone") ?? "";
  const { verifyOtp } = useAuth();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await verifyOtp(phone, code);
      const redirect = params.get("redirect");
      router.push(redirect?.startsWith("/") && !redirect.startsWith("//") ? redirect : "/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "کد نادرست یا منقضی شده");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-xl border border-border bg-bg-elevated p-6 md:p-8">
        <h1 className="mb-2 text-center text-2xl font-bold text-fg">تأیید کد</h1>
        <p className="mb-6 text-center text-xs text-fg-muted">
          کد ۶ رقمی ارسال‌شده به <span dir="ltr" className="text-fg">{phone || "شمارهٔ شما"}</span> را وارد کن
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input
            label="کد تأیید"
            name="code"
            placeholder="123456"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
            pattern="\d{6}"
            maxLength={6}
            dir="ltr"
            className="text-center text-lg tracking-widest"
            autoFocus
          />

          {error && (
            <div className="rounded-md border border-danger/30 bg-danger/10 p-3 text-xs text-danger">
              {error}
            </div>
          )}

          <Button type="submit" loading={loading}>
            تأیید و ورود
          </Button>

          <p className="mt-2 text-center text-xs text-fg-subtle">
            در محیط توسعه، کد در لاگ سرور چاپ می‌شود. جستجو برای{" "}
            <code className="text-fg-muted">[SMS-DEV] OTP</code>
          </p>
        </form>
      </div>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-fg-muted">بارگذاری…</div>}>
      <VerifyForm />
    </Suspense>
  );
}

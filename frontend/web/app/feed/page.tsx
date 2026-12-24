"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { api } from "@/lib/api";

export default function FeedPage() {
  const { data: feed, isLoading } = useQuery({
    queryKey: ["activity-feed"],
    queryFn: () => api.getActivityFeed(30),
  });

  return (
    <div className="container-app py-6 md:py-10">
      <h1 className="mb-6 text-2xl md:text-3xl font-bold text-fg">فعالیت دوستان</h1>

      {isLoading ? (
        <p className="text-sm text-fg-muted">بارگذاری…</p>
      ) : feed && feed.length > 0 ? (
        <div className="flex flex-col gap-2">
          {feed.map((item) => (
            <div
              key={item.id}
              className="rounded-lg border border-border bg-bg-elevated p-4 flex items-center gap-3"
            >
              <div className="h-10 w-10 rounded-full bg-gradient-to-br from-accent/30 to-accent-strong/20 flex items-center justify-center text-sm font-bold text-accent">
                {item.username.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-fg">
                  <Link href={`/user/${item.userId}`} className="text-accent hover:underline">
                    {item.username}
                  </Link>
                  {" "}در حال گوش‌دادن به{" "}
                  <span className="font-medium">{item.trackTitle}</span>
                </p>
                <p className="text-xs text-fg-muted mt-1">{item.artistName}</p>
              </div>
              <span className="text-xs text-fg-subtle">
                {new Date(item.playedAt).toLocaleDateString("fa-IR")}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-md border border-border bg-bg-elevated p-8 text-center">
          <p className="text-sm text-fg-muted mb-2">فعالیتی در فید نیست.</p>
          <p className="text-xs text-fg-subtle">
            کاربران بیشتری را دنبال کن تا فعالیت‌هایشان را اینجا ببینی.
          </p>
        </div>
      )}
    </div>
  );
}

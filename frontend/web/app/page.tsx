"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { api, API_BASE_URL } from "@/lib/api";
import { AlbumCard, TrackList } from "@/components/Cards";
import { useAuth } from "@/lib/auth";

export default function Home() {
  const { isAuthenticated } = useAuth();

  // Discover endpoint — تمام داده‌های صفحهٔ خانه در یک درخواست
  const { data: discover, isLoading } = useQuery({
    queryKey: ["discover"],
    queryFn: () => api.getDiscover(12),
  });

  // اخیراً پخش‌شده (فقط کاربران وارد‌شده)
  const { data: recent } = useQuery({
    queryKey: ["recently-played-home"],
    queryFn: () => api.getRecentlyPlayed(6),
    enabled: isAuthenticated,
  });

  // V2: توصیه‌های شخصی‌سازی‌شده
  const { data: recommendations } = useQuery({
    queryKey: ["recommendations"],
    queryFn: () => api.getRecommendations(6),
    enabled: isAuthenticated,
  });

  return (
    <div className="container-app py-6 md:py-10">
      {/* Hero */}
      <section className="mb-10 relative overflow-hidden rounded-xl border border-border bg-gradient-to-br from-bg-elevated to-bg p-6 md:p-10">
        <div
          aria-hidden
          className="absolute inset-0 opacity-30 pointer-events-none"
          style={{
            background:
              "radial-gradient(60% 50% at 70% 0%, rgba(167,139,250,0.25) 0%, transparent 70%)",
          }}
        />
        <div className="relative flex flex-col items-start gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-bg px-3 py-1 text-xs text-fg-muted">
            <span className="h-2 w-2 rounded-full bg-success" />
            فاز ۵ — کشف و جستجو
          </span>
          <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-fg">
            نوا<span className="text-accent">.</span>
          </h1>
          <p className="text-base md:text-lg text-fg-muted max-w-xl">
            موسیقی را کشف کن — وب ریسپانسیو و اپ Android.
          </p>
          <div className="flex gap-2 mt-2">
            {!isAuthenticated && (
              <Link
                href="/auth/signup"
                className="rounded-md bg-accent-strong px-4 py-2 text-sm font-medium text-white transition hover:bg-accent"
              >
                شروع رایگان
              </Link>
            )}
            <a
              href={`${API_BASE_URL}/scalar`}
              target="_blank"
              rel="noreferrer"
              className="rounded-md border border-border bg-bg-elevated px-4 py-2 text-sm font-medium text-fg transition hover:bg-bg-hover"
            >
              مستندات API
            </a>
          </div>
        </div>
      </section>

      {/* Recently played (کاربران وارد‌شده) */}
      {isAuthenticated && recent && recent.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-4 text-xl md:text-2xl font-semibold text-fg">اخیراً پخش‌شده</h2>
          <TrackList tracks={recent} />
        </section>
      )}

      {/* Recommendations (V2 — کاربران وارد‌شده) */}
      {isAuthenticated && recommendations && recommendations.tracks.length > 0 && (
        <section className="mb-10">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xl md:text-2xl font-semibold text-fg">پیشنهاد برای تو</h2>
          </div>
          <p className="mb-4 text-xs text-fg-muted">{recommendations.basedOn}</p>
          <TrackList tracks={recommendations.tracks} />
        </section>
      )}

      {/* Genres chips */}
      {discover?.genres && discover.genres.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-sm font-medium text-fg-muted">ژانرها</h2>
          <div className="flex flex-wrap gap-2">
            {discover.genres.map((g) => (
              <Link
                key={g.id}
                href={`/search?genre=${g.slug}`}
                className="rounded-full border border-border bg-bg-elevated px-3 py-1 text-xs text-fg-muted hover:text-fg hover:border-border-strong"
              >
                {g.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* New releases */}
      <section className="mb-10">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl md:text-2xl font-semibold text-fg">نوترین‌ها</h2>
          <Link href="/search" className="text-xs text-fg-muted hover:text-fg">
            همه →
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-lg border border-border bg-bg-elevated p-3 animate-pulse">
                <div className="mb-3 aspect-square w-full rounded-md bg-bg-muted" />
                <div className="h-3 w-20 bg-bg-muted rounded mb-2" />
                <div className="h-2 w-16 bg-bg-muted rounded" />
              </div>
            ))}
          </div>
        ) : discover?.newReleases && discover.newReleases.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-6">
            {discover.newReleases.map((a) => <AlbumCard key={a.id} album={a} />)}
          </div>
        ) : (
          <div className="rounded-md border border-border bg-bg-elevated p-8 text-center">
            <p className="text-sm text-fg-muted">
              هنوز آلبومی منتشر نشده. بک‌اند را اجرا و دستور{" "}
              <code className="text-accent">dotnet run -- seed</code>{" "}
              را بزن.
            </p>
          </div>
        )}
      </section>

      {/* Top tracks */}
      {discover?.topTracks && discover.topTracks.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-4 text-xl md:text-2xl font-semibold text-fg">محبوب‌ترین‌ها</h2>
          <TrackList tracks={discover.topTracks.slice(0, 5)} />
        </section>
      )}

      {/* Trending albums */}
      {discover?.trendingAlbums && discover.trendingAlbums.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-4 text-xl md:text-2xl font-semibold text-fg">ترند آلبوم‌ها</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-6">
            {discover.trendingAlbums.slice(0, 6).map((a) => <AlbumCard key={a.id} album={a} />)}
          </div>
        </section>
      )}

      {/* Moods */}
      {discover?.moods && discover.moods.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-3 text-sm font-medium text-fg-muted">حال‌وهوا</h2>
          <div className="flex flex-wrap gap-2">
            {discover.moods.map((m) => (
              <Link
                key={m.id}
                href={`/search?mood=${m.slug}`}
                className="rounded-full border border-border bg-bg-elevated px-3 py-1 text-xs text-fg-muted hover:text-fg hover:border-border-strong"
              >
                {m.name}
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

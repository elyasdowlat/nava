"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type SearchSuggestion, type SearchResults } from "@/lib/api";
import { TrackList, AlbumCard, ArtistCard } from "@/components/Cards";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/lib/auth";

type Tab = "all" | "tracks" | "albums" | "artists";

export default function SearchPage() {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [tab, setTab] = useState<Tab>("all");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [debouncedQuery, setDebouncedQuery] = useState("");

  // Debounce برای autocomplete
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (query.length < 2) {
      setDebouncedQuery("");
      return;
    }
    debounceRef.current = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query]);

  // Autocomplete
  const { data: suggestions } = useQuery({
    queryKey: ["suggest", debouncedQuery],
    queryFn: () => api.suggest(debouncedQuery, 8),
    enabled: debouncedQuery.length >= 2 && showSuggestions,
  });

  // تاریخچهٔ جستجو
  const historyQuery = useQuery({
    queryKey: ["search-history"],
    queryFn: () => api.getSearchHistory(),
    enabled: isAuthenticated && !submitted,
  });

  // جستجوی کامل
  const searchQuery = useQuery({
    queryKey: ["search", submitted],
    queryFn: () => api.search(submitted),
    enabled: !!submitted,
  });

  const clearHistory = useMutation({
    mutationFn: () => api.clearSearchHistory(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["search-history"] }),
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (query.trim()) {
      setSubmitted(query.trim());
      setShowSuggestions(false);
    }
  }

  function selectSuggestion(s: SearchSuggestion) {
    setQuery(s.text);
    setSubmitted(s.text);
    setShowSuggestions(false);
  }

  function pickFromHistory(q: string) {
    setQuery(q);
    setSubmitted(q);
  }

  const results = searchQuery.data;
  const tracks = results?.tracks ?? [];
  const albums = results?.albums ?? [];
  const artists = results?.artists ?? [];

  return (
    <div className="container-app py-6 md:py-10">
      <h1 className="mb-6 text-2xl md:text-3xl font-bold text-fg">جستجو</h1>

      {/* Search input با suggestions */}
      <div className="relative max-w-2xl">
        <form onSubmit={handleSubmit}>
          <Input
            name="q"
            placeholder="آهنگ، هنرمند یا آلبوم…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShowSuggestions(true);
              if (!e.target.value) setSubmitted("");
            }}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
            autoFocus
          />
        </form>

        {/* Autocomplete dropdown */}
        {showSuggestions && suggestions && suggestions.length > 0 && (
          <div className="absolute z-30 mt-1 w-full rounded-md border border-border bg-bg-elevated shadow-lg max-h-80 overflow-y-auto">
            {suggestions.map((s, i) => (
              <button
                key={`${s.id ?? i}-${s.text}`}
                onClick={() => selectSuggestion(s)}
                className="flex w-full items-center gap-3 px-3 py-2.5 text-right hover:bg-bg-hover"
              >
                <span className="text-xs text-fg-subtle uppercase">{typeLabel(s.type)}</span>
                <div className="flex-1 min-w-0">
                  <div className="truncate text-sm text-fg">{s.text}</div>
                  {s.subtitle && <div className="truncate text-xs text-fg-muted">{s.subtitle}</div>}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* History (وقتی submitted نیست) */}
      {!submitted && isAuthenticated && (
        <div className="mt-6 max-w-2xl">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-medium text-fg-muted">جستجوهای اخیر</h2>
            {historyQuery.data && historyQuery.data.length > 0 && (
              <button
                onClick={() => clearHistory.mutate()}
                className="text-xs text-fg-subtle hover:text-fg"
              >
                پاک‌کردن
              </button>
            )}
          </div>
          {historyQuery.data && historyQuery.data.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {historyQuery.data.map((h, i) => (
                <button
                  key={i}
                  onClick={() => pickFromHistory(h.query)}
                  className="rounded-full border border-border bg-bg-elevated px-3 py-1 text-xs text-fg-muted hover:text-fg hover:border-border-strong"
                >
                  {h.query}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-xs text-fg-subtle">هنوز جستجو نکرده‌ای.</p>
          )}
        </div>
      )}

      {/* Results */}
      {submitted && (
        <div className="mt-8">
          {searchQuery.isLoading ? (
            <p className="text-sm text-fg-muted">در حال جستجو…</p>
          ) : results && results.totalCount > 0 ? (
            <>
              {/* Tabs */}
              <div className="mb-6 flex gap-2 border-b border-border">
                {(["all", "tracks", "albums", "artists"] as Tab[]).map((t) => (
                  <button
                    key={t}
                    onClick={() => setTab(t)}
                    className={`px-4 py-2 text-sm border-b-2 -mb-px transition ${
                      tab === t
                        ? "border-accent text-fg"
                        : "border-transparent text-fg-muted hover:text-fg"
                    }`}
                  >
                    {tabLabel(t, results)}
                  </button>
                ))}
              </div>

              {/* All / Tracks */}
              {(tab === "all" || tab === "tracks") && tracks.length > 0 && (
                <section className="mb-8">
                  {(tab === "all") && <h2 className="mb-3 text-sm font-medium text-fg-muted">آهنگ‌ها</h2>}
                  <TrackList tracks={tracks} />
                </section>
              )}

              {/* All / Albums */}
              {(tab === "all" || tab === "albums") && albums.length > 0 && (
                <section className="mb-8">
                  {tab === "all" && <h2 className="mb-3 text-sm font-medium text-fg-muted">آلبوم‌ها</h2>}
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-6">
                    {albums.map((a) => <AlbumCard key={a.id} album={a} />)}
                  </div>
                </section>
              )}

              {/* All / Artists */}
              {(tab === "all" || tab === "artists") && artists.length > 0 && (
                <section className="mb-8">
                  {tab === "all" && <h2 className="mb-3 text-sm font-medium text-fg-muted">هنرمندان</h2>}
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-6">
                    {artists.map((a) => <ArtistCard key={a.id} artist={a} />)}
                  </div>
                </section>
              )}
            </>
          ) : (
            <div className="rounded-md border border-border bg-bg-elevated p-8 text-center">
              <p className="text-sm text-fg-muted">چیزی برای «{submitted}» پیدا نشد.</p>
            </div>
          )}
        </div>
      )}

      {/* Trending (وقتی submitted نیست) */}
      {!submitted && (
        <TrendingSection />
      )}
    </div>
  );
}

function TrendingSection() {
  const { data: trending } = useQuery({
    queryKey: ["trending"],
    queryFn: () => api.getTrending(10),
  });

  if (!trending || trending.length === 0) return null;

  return (
    <section className="mt-8">
      <h2 className="mb-4 text-xl font-semibold text-fg">ترندها</h2>
      <TrackList tracks={trending} />
    </section>
  );
}

function typeLabel(type: string): string {
  switch (type) {
    case "track": return "آهنگ";
    case "album": return "آلبوم";
    case "artist": return "هنرمند";
    default: return type;
  }
}

function tabLabel(tab: Tab, results: SearchResults): string {
  switch (tab) {
    case "all": return `همه (${results.totalCount})`;
    case "tracks": return `آهنگ‌ها (${results.tracks.length})`;
    case "albums": return `آلبوم‌ها (${results.albums.length})`;
    case "artists": return `هنرمندان (${results.artists.length})`;
  }
}

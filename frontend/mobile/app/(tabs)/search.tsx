/**
 * جستجو — autocomplete + history + tabs.
 */
import React, { useState, useEffect, useRef } from "react";
import { View, Text, TextInput, ScrollView, Pressable, FlatList, StyleSheet, ActivityIndicator } from "react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { api, type SearchSuggestion } from "@/lib/api";
import { colors } from "@/lib/theme";
import { AlbumCard, ArtistCard, TrackList } from "@/components/Cards";
import { MiniPlayerBar } from "@/components/MiniPlayerBar";
import { useAuth } from "@/lib/auth";

type Tab = "all" | "tracks" | "albums" | "artists";

export default function SearchScreen() {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [debounced, setDebounced] = useState("");
  const [showSuggest, setShowSuggest] = useState(false);
  const [tab, setTab] = useState<Tab>("all");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (query.length < 2) { setDebounced(""); return; }
    debounceRef.current = setTimeout(() => setDebounced(query), 300);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query]);

  const suggestQuery = useQuery({
    queryKey: ["suggest", debounced],
    queryFn: () => api.suggest(debounced, 8),
    enabled: debounced.length >= 2 && showSuggest,
  });

  const historyQuery = useQuery({
    queryKey: ["search-history"],
    queryFn: () => api.getSearchHistory(),
    enabled: isAuthenticated && !submitted,
  });

  const searchQuery = useQuery({
    queryKey: ["search", submitted],
    queryFn: () => api.search(submitted),
    enabled: !!submitted,
  });

  const trendingQuery = useQuery({
    queryKey: ["trending"],
    queryFn: () => api.getTrending(10),
    enabled: !submitted,
  });

  const clearHistory = useMutation({
    mutationFn: () => api.clearSearchHistory(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["search-history"] }),
  });

  function submit(q?: string) {
    const text = (q ?? query).trim();
    if (text) { setQuery(text); setSubmitted(text); setShowSuggest(false); }
  }

  function selectSuggestion(s: SearchSuggestion) {
    setQuery(s.text);
    submit(s.text);
  }

  const results = searchQuery.data;
  const tracks = results?.tracks ?? [];
  const albums = results?.albums ?? [];
  const artists = results?.artists ?? [];

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>جستجو</Text>
        <TextInput
          style={styles.input}
          placeholder="آهنگ، هنرمند یا آلبوم…"
          placeholderTextColor={colors.fgSubtle}
          value={query}
          onChangeText={(t) => { setQuery(t); setShowSuggest(true); if (!t) setSubmitted(""); }}
          onFocus={() => setShowSuggest(true)}
          onBlur={() => setTimeout(() => setShowSuggest(false), 200)}
          onSubmitEditing={() => submit()}
          returnKeyType="search"
        />

        {/* Autocomplete dropdown */}
        {showSuggest && suggestQuery.data && suggestQuery.data.length > 0 && (
          <View style={styles.suggestBox}>
            {suggestQuery.data.map((s, i) => (
              <Pressable
                key={`${s.id ?? i}-${s.text}`}
                style={styles.suggestItem}
                onPress={() => selectSuggestion(s)}
              >
                <Text style={styles.suggestType}>{typeLabel(s.type)}</Text>
                <View style={styles.suggestInfo}>
                  <Text style={styles.suggestText} numberOfLines={1}>{s.text}</Text>
                  {s.subtitle ? <Text style={styles.suggestSubtitle} numberOfLines={1}>{s.subtitle}</Text> : null}
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* History */}
        {!submitted && isAuthenticated && (
          <View style={styles.section}>
            <View style={styles.row}>
              <Text style={styles.sectionTitleSmall}>جستجوهای اخیر</Text>
              {historyQuery.data && historyQuery.data.length > 0 && (
                <Pressable onPress={() => clearHistory.mutate()}>
                  <Text style={styles.clearBtn}>پاک‌کردن</Text>
                </Pressable>
              )}
            </View>
            {historyQuery.data && historyQuery.data.length > 0 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {historyQuery.data.map((h, i) => (
                  <Pressable key={i} style={styles.chip} onPress={() => submit(h.query)}>
                    <Text style={styles.chipText}>{h.query}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            ) : (
              <Text style={styles.muted}>هنوز جستجو نکرده‌ای.</Text>
            )}
          </View>
        )}

        {/* Trending */}
        {!submitted && trendingQuery.data && trendingQuery.data.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>ترندها</Text>
            <TrackList tracks={trendingQuery.data} />
          </View>
        )}

        {/* Results */}
        {submitted && (
          <View style={styles.section}>
            {searchQuery.isLoading ? (
              <ActivityIndicator color={colors.accent} style={{ padding: 20 }} />
            ) : results && results.totalCount > 0 ? (
              <>
                {/* Tabs */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabs}>
                  {(["all", "tracks", "albums", "artists"] as Tab[]).map((t) => (
                    <Pressable
                      key={t}
                      style={[styles.tab, tab === t && styles.tabActive]}
                      onPress={() => setTab(t)}
                    >
                      <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
                        {tabLabel(t, results)}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>

                {(tab === "all" || tab === "tracks") && tracks.length > 0 && (
                  <View style={styles.resultSection}>
                    {tab === "all" && <Text style={styles.resultTitle}>آهنگ‌ها</Text>}
                    <TrackList tracks={tracks} />
                  </View>
                )}

                {(tab === "all" || tab === "albums") && albums.length > 0 && (
                  <View style={styles.resultSection}>
                    {tab === "all" && <Text style={styles.resultTitle}>آلبوم‌ها</Text>}
                    <View style={styles.grid}>
                      {albums.map((a) => (
                        <View key={a.id} style={styles.gridItem}>
                          <AlbumCard album={a} />
                        </View>
                      ))}
                    </View>
                  </View>
                )}

                {(tab === "all" || tab === "artists") && artists.length > 0 && (
                  <View style={styles.resultSection}>
                    {tab === "all" && <Text style={styles.resultTitle}>هنرمندان</Text>}
                    <View style={styles.grid}>
                      {artists.map((a) => (
                        <View key={a.id} style={styles.gridItem}>
                          <ArtistCard artist={a} />
                        </View>
                      ))}
                    </View>
                  </View>
                )}
              </>
            ) : (
              <View style={styles.empty}>
                <Text style={styles.muted}>چیزی پیدا نشد.</Text>
              </View>
            )}
          </View>
        )}

        <View style={{ height: 80 }} />
      </ScrollView>
      <MiniPlayerBar />
    </SafeAreaView>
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

function tabLabel(tab: Tab, r: { tracks: unknown[]; albums: unknown[]; artists: unknown[]; totalCount: number }): string {
  switch (tab) {
    case "all": return `همه (${r.totalCount})`;
    case "tracks": return `آهنگ‌ها (${r.tracks.length})`;
    case "albums": return `آلبوم‌ها (${r.albums.length})`;
    case "artists": return `هنرمندان (${r.artists.length})`;
  }
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: { padding: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  title: { fontSize: 24, fontWeight: "bold", color: colors.fg, marginBottom: 12 },
  input: { backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, color: colors.fg, fontSize: 14 },
  suggestBox: { position: "absolute", top: 88, left: 16, right: 16, backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border, borderRadius: 8, zIndex: 10, maxHeight: 280 },
  suggestItem: { flexDirection: "row", alignItems: "center", paddingVertical: 10, paddingHorizontal: 12, gap: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  suggestType: { color: colors.fgSubtle, fontSize: 10, width: 48 },
  suggestInfo: { flex: 1 },
  suggestText: { color: colors.fg, fontSize: 13 },
  suggestSubtitle: { color: colors.fgMuted, fontSize: 11, marginTop: 2 },
  section: { padding: 16, paddingTop: 16 },
  sectionTitle: { fontSize: 18, fontWeight: "600", color: colors.fg, marginBottom: 12 },
  sectionTitleSmall: { fontSize: 14, color: colors.fgMuted },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  clearBtn: { color: colors.fgSubtle, fontSize: 12 },
  chip: { backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, marginRight: 8 },
  chipText: { color: colors.fgMuted, fontSize: 12 },
  muted: { color: colors.fgMuted, fontSize: 13 },
  tabs: { flexDirection: "row", marginBottom: 16 },
  tab: { backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6, marginRight: 8 },
  tabActive: { backgroundColor: colors.bgHover, borderColor: colors.accent },
  tabText: { color: colors.fgMuted, fontSize: 12 },
  tabTextActive: { color: colors.fg, fontWeight: "500" },
  resultSection: { marginBottom: 16 },
  resultTitle: { color: colors.fgMuted, fontSize: 13, marginBottom: 8 },
  grid: { flexDirection: "row", flexWrap: "wrap", margin: -4 },
  gridItem: { width: "50%" },
  empty: { backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 24, alignItems: "center" },
});

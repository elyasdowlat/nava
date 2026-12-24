/**
 * Nava API client — کامل با احراز هویت و refresh توکن خودکار.
 * تمام endpointهای فاز ۱ را پوشش می‌دهد.
 */

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5045";

const TOKEN_KEY = "nava_auth";
const LOCALE_KEY = "nava_locale";

// --- Types ---

export interface AppInfo {
  name: string;
  localizedName: string;
  tagline: string;
  apiVersion: string;
  environment: string;
}

export interface AuthResponse {
  accessToken: string;
  expiresAt: string;
  refreshToken: string;
  user: User;
}

export interface User {
  id: string;
  username: string;
  displayName: string | null;
  email: string | null;
  phoneNumber: string | null;
  locale: string;
  theme: string;
  role: string;
  subscriptionTier: string;
  subscriptionExpiresAt: string | null;
  isPremium: boolean;
  avatarUrl: string | null;
}

export interface Artist {
  id: string;
  name: string;
  localizedName: string | null;
  bio: string | null;
  imageUrl: string | null;
  monthlyListeners: number;
}

export interface Album {
  id: string;
  artistId: string;
  artistName: string;
  title: string;
  localizedTitle: string | null;
  coverUrl: string | null;
  releaseDate: string;
  type: string;
  isExplicit: boolean;
  trackCount: number;
}

export interface Track {
  id: string;
  albumId: string;
  albumTitle: string;
  artistId: string | null;
  artistName: string;
  title: string;
  localizedTitle: string | null;
  trackNumber: number;
  durationMs: number;
  isExplicit: boolean;
  previewUrl: string | null;
  playCount: number;
}

export interface AlbumDetail extends Album {
  tracks: Track[];
}

export interface ArtistDetail extends Artist {
  albums: Album[];
  topTracks: Track[];
}

export interface Genre {
  id: string;
  name: string;
  slug: string;
}

export interface Mood {
  id: string;
  name: string;
  slug: string;
}

export interface Playlist {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  coverUrl: string | null;
  isPublic: boolean;
  trackCount: number;
  totalDurationMs: number;
  createdAt: string;
}

export interface PlaylistItem {
  id: string;
  playlistId: string;
  trackId: string;
  position: number;
  addedAt: string;
  track: Track;
}

export interface PlaylistDetail extends Playlist {
  items: PlaylistItem[];
}

// Phase 5: Search & Discovery

export interface SearchResults {
  tracks: Track[];
  albums: Album[];
  artists: Artist[];
  totalCount: number;
}

export interface SearchSuggestion {
  text: string;
  type: string;  // "track" | "album" | "artist"
  id: string | null;
  subtitle: string | null;
}

export interface SearchHistoryItem {
  query: string;
  searchedAt: string;
}

export interface Discover {
  newReleases: Album[];
  topTracks: Track[];
  genres: Genre[];
  moods: Mood[];
  trendingAlbums: Album[];
}

export interface DownloadUrlResponse {
  trackId: string;
  title: string;
  downloadUrl: string;
  quality: string;
  codec: string;
  bitrateKbps: number;
  durationMs: number;
}

export interface AdInfo {
  id: string;
  title: string;
  sponsorName: string;
  type: string;
  audioUrl: string | null;
  imageUrl: string | null;
  durationMs: number;
}

// V2 types

export interface Recommendation {
  tracks: Track[];
  albums: Album[];
  basedOn: string;
}

export interface UserProfile {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  followersCount: number;
  followingCount: number;
  publicPlaylistsCount: number;
}

export interface ActivityItem {
  id: string;
  userId: string;
  username: string;
  trackId: string;
  trackTitle: string;
  artistName: string;
  playedAt: string;
}

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string | null;
  data: string | null;
  createdAt: string;
  isRead: boolean;
}

export interface Lyrics {
  trackId: string;
  trackTitle: string;
  plainLyrics: string | null;
  syncedLyrics: string | null;
  isSynced: boolean;
}

export interface AdminArtist { id: string; name: string; localizedName: string | null; bio: string | null; imageUrl: string | null; monthlyListeners: number; albumCount: number }
export interface AdminAlbum { id: string; artistId: string; artistName: string; title: string; localizedTitle: string | null; coverUrl: string | null; releaseDate: string; type: string; isExplicit: boolean; trackCount: number }
export interface AdminTrack { id: string; albumId: string; albumTitle: string; artistName: string; title: string; localizedTitle: string | null; trackNumber: number; durationMs: number; isExplicit: boolean; previewUrl: string | null; lyrics: string | null; syncedLyrics: string | null; genres: string[]; moods: string[]; audioFiles: Array<{ id: string; quality: string; manifestUrl: string; codec: string; bitrateKbps: number }> }
export interface AdminLookups { artists: Array<{ id: string; name: string }>; albums: Array<{ id: string; title: string; artistName: string }>; genres: Genre[]; moods: Mood[] }

// Parsed synced lyric line
export interface LyricLine {
  timeMs: number;
  text: string;
}

/** Parse LRC format to array of timed lines. */
export function parseSyncedLyrics(lrc: string): LyricLine[] {
  const lines: LyricLine[] = [];
  const regex = /\[(\d{2}):(\d{2})\.(\d{2,3})\](.*)/;
  for (const rawLine of lrc.split("\n")) {
    const match = rawLine.match(regex);
    if (!match) continue;
    const min = parseInt(match[1], 10);
    const sec = parseInt(match[2], 10);
    const ms = parseInt(match[3].padEnd(3, "0"), 10);
    const timeMs = min * 60_000 + sec * 1000 + ms;
    const text = match[4].trim();
    if (text) lines.push({ timeMs, text });
  }
  return lines.sort((a, b) => a.timeMs - b.timeMs);
}

/** Find active lyric line index for current position. */
export function findActiveLyricIndex(lines: LyricLine[], positionMs: number): number {
  let activeIndex = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].timeMs <= positionMs) {
      activeIndex = i;
    } else {
      break;
    }
  }
  return activeIndex;
}

// --- Token storage ---

export interface StoredAuth {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
  user: User;
}

export function getStoredAuth(): StoredAuth | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(TOKEN_KEY);
    return raw ? (JSON.parse(raw) as StoredAuth) : null;
  } catch {
    return null;
  }
}

export function setStoredAuth(auth: StoredAuth): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(TOKEN_KEY, JSON.stringify(auth));
}

export function clearStoredAuth(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
}

export function getStoredLocale(): "fa" | "en" {
  if (typeof window === "undefined") return "fa";
  const v = localStorage.getItem(LOCALE_KEY);
  return v === "en" ? "en" : "fa";
}

export function setStoredLocale(locale: "fa" | "en"): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(LOCALE_KEY, locale);
}

// --- Fetch helper with auth ---

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  const stored = getStoredAuth();
  if (!stored?.refreshToken) return null;

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accessToken: stored.accessToken,
          refreshToken: stored.refreshToken,
        }),
      });
      if (!res.ok) {
        clearStoredAuth();
        return null;
      }
      const data = (await res.json()) as AuthResponse;
      setStoredAuth({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        expiresAt: data.expiresAt,
        user: data.user,
      });
      return data.accessToken;
    } catch {
      clearStoredAuth();
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

async function fetchJson<T>(
  path: string,
  init: RequestInit = {},
  requireAuth = false
): Promise<T> {
  const stored = getStoredAuth();
  const headers: Record<string, string> = { ...(init.headers as Record<string, string> ?? {}) };
  if (!(typeof FormData !== "undefined" && init.body instanceof FormData)) headers["Content-Type"] ??= "application/json";

  if (requireAuth && stored) {
    headers["Authorization"] = `Bearer ${stored.accessToken}`;
  }

  let res = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });

  // در صورت 401، refresh و retry
  if (res.status === 401 && requireAuth && stored) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      headers["Authorization"] = `Bearer ${newToken}`;
      res = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
    }
  }

  if (!res.ok) {
    let errorMsg = `API ${res.status}`;
    try {
      const body = await res.json();
      errorMsg = body.error ?? body.message ?? errorMsg;
    } catch {
      // پاسخ بدون body JSON
    }
    throw new Error(errorMsg);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

// --- API methods ---

export const api = {
  // Public
  getAppInfo: () => fetchJson<AppInfo>("/config/app-info"),
  getHealth: () => fetchJson<{ status: string; service: string }>("/health"),

  // Auth
  registerByEmail: (email: string, password: string, username?: string, displayName?: string) =>
    fetchJson<AuthResponse>("/auth/register/email", {
      method: "POST",
      body: JSON.stringify({ email, password, username, displayName }),
    }),

  registerByPhone: (phoneNumber: string, username?: string, displayName?: string) =>
    fetchJson<{ message: string; otpRequired: boolean }>("/auth/register/phone", {
      method: "POST",
      body: JSON.stringify({ phoneNumber, username, displayName }),
    }),

  verifyOtp: (phoneNumber: string, code: string) =>
    fetchJson<AuthResponse>("/auth/verify-otp", {
      method: "POST",
      body: JSON.stringify({ phoneNumber, code }),
    }),

  loginByEmail: (email: string, password: string) =>
    fetchJson<AuthResponse>("/auth/login/email", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  loginByPhone: (phoneNumber: string) =>
    fetchJson<{ message: string; otpRequired: boolean }>("/auth/login/phone", {
      method: "POST",
      body: JSON.stringify({ phoneNumber }),
    }),

  logout: (refreshToken: string) =>
    fetchJson<{ message: string }>("/auth/logout", {
      method: "POST",
      body: JSON.stringify({ refreshToken }),
    }, true),

  // Catalog
  getGenres: () => fetchJson<Genre[]>("/catalog/genres"),
  getMoods: () => fetchJson<Mood[]>("/catalog/moods"),
  getNewReleases: (page = 1, pageSize = 20) =>
    fetchJson<Album[]>(`/catalog/albums?page=${page}&pageSize=${pageSize}`),
  getAlbum: (id: string) => fetchJson<AlbumDetail>(`/catalog/albums/${id}`),
  getArtist: (id: string) => fetchJson<ArtistDetail>(`/catalog/artists/${id}`),
  getArtistTopTracks: (id: string, limit = 10) =>
    fetchJson<Track[]>(`/catalog/artists/${id}/top-tracks?limit=${limit}`),
  getTrack: (id: string) => fetchJson<Track>(`/catalog/tracks/${id}`),

  // Admin catalog management
  adminDashboard: () => fetchJson<{ artists: number; albums: number; tracks: number; genres: number; recentAlbums: Array<{ id: string; title: string; artistName: string; releaseDate: string; trackCount: number }> }>("/admin/catalog/dashboard", {}, true),
  adminLookups: () => fetchJson<AdminLookups>("/admin/catalog/lookups", {}, true),
  adminArtists: (q = "") => fetchJson<AdminArtist[]>(`/admin/catalog/artists${q ? `?q=${encodeURIComponent(q)}` : ""}`, {}, true),
  adminAlbums: (q = "") => fetchJson<AdminAlbum[]>(`/admin/catalog/albums${q ? `?q=${encodeURIComponent(q)}` : ""}`, {}, true),
  adminTracks: (q = "") => fetchJson<AdminTrack[]>(`/admin/catalog/tracks${q ? `?q=${encodeURIComponent(q)}` : ""}`, {}, true),
  adminSaveArtist: (id: string | null, data: { name: string; localizedName: string; bio: string; imageUrl: string }) => fetchJson<void>(id ? `/admin/catalog/artists/${id}` : "/admin/catalog/artists", { method: id ? "PUT" : "POST", body: JSON.stringify(data) }, true),
  adminSaveAlbum: (id: string | null, data: { artistId: string; title: string; localizedTitle: string; coverUrl: string; releaseDate: string; type: string; isExplicit: boolean }) => fetchJson<void>(id ? `/admin/catalog/albums/${id}` : "/admin/catalog/albums", { method: id ? "PUT" : "POST", body: JSON.stringify({ ...data, releaseDate: new Date(`${data.releaseDate}T12:00:00Z`).toISOString() }) }, true),
  adminSaveTrack: (id: string | null, data: { albumId: string; title: string; localizedTitle: string; trackNumber: number; durationMs: number; isExplicit: boolean; previewUrl: string; lyrics: string; syncedLyrics: string; audioFiles: Array<{ quality: string; manifestUrl: string; codec: string; bitrateKbps: number }>; genreIds: string[]; moodIds: string[] }) => fetchJson<void>(id ? `/admin/catalog/tracks/${id}` : "/admin/catalog/tracks", { method: id ? "PUT" : "POST", body: JSON.stringify({ ...data, id }) }, true),
  adminDelete: (kind: "artists" | "albums" | "tracks", id: string) => fetchJson<void>(`/admin/catalog/${kind}/${id}`, { method: "DELETE" }, true),
  adminUpload: async (file: File, kind: "cover" | "audio"): Promise<{ url: string; name: string; size: number }> => {
    const stored = getStoredAuth();
    const form = new FormData(); form.append("file", file);
    const res = await fetch(`${API_BASE_URL}/admin/catalog/uploads?kind=${kind}`, { method: "POST", headers: stored ? { Authorization: `Bearer ${stored.accessToken}` } : {}, body: form });
    if (!res.ok) { const body = await res.json().catch(() => ({})); throw new Error(body.error ?? `API ${res.status}`); }
    return res.json();
  },

  // Lyrics
  getLyrics: (trackId: string) =>
    fetchJson<Lyrics>(`/catalog/tracks/${trackId}/lyrics`),

  // Phase 5: Discovery
  getTopTracks: (limit = 20) => fetchJson<Track[]>(`/catalog/tracks/top?limit=${limit}`),
  getAlbumsByGenre: (slug: string, limit = 20) =>
    fetchJson<Album[]>(`/catalog/albums/by-genre/${slug}?limit=${limit}`),
  getTracksByMood: (slug: string, limit = 20) =>
    fetchJson<Track[]>(`/catalog/tracks/by-mood/${slug}?limit=${limit}`),
  getDiscover: (limit = 10) => fetchJson<Discover>(`/catalog/discover?limit=${limit}`),

  // Phase 5: Search
  search: (q: string, page = 1, pageSize = 20) =>
    fetchJson<SearchResults>(`/search?q=${encodeURIComponent(q)}&page=${page}&pageSize=${pageSize}`),
  suggest: (q: string, limit = 8) =>
    fetchJson<SearchSuggestion[]>(`/search/suggest?q=${encodeURIComponent(q)}&limit=${limit}`),
  getSearchHistory: () => fetchJson<SearchHistoryItem[]>("/search/history", {}, true),
  clearSearchHistory: () =>
    fetchJson<{ message: string }>("/search/history", { method: "DELETE" }, true),
  getTrending: (limit = 20) => fetchJson<Track[]>(`/search/trending?limit=${limit}`),

  // Library (require auth)
  getLikedTracks: (page = 1, pageSize = 50) =>
    fetchJson<Track[]>(`/library/tracks?page=${page}&pageSize=${pageSize}`, {}, true),
  likeTrack: (trackId: string) =>
    fetchJson<{ message: string }>(`/library/tracks/${trackId}/like`, { method: "POST" }, true),
  unlikeTrack: (trackId: string) =>
    fetchJson<{ message: string }>(`/library/tracks/${trackId}/like`, { method: "DELETE" }, true),

  getMyPlaylists: () => fetchJson<Playlist[]>("/library/playlists", {}, true),
  createPlaylist: (title: string, description?: string, isPublic = false) =>
    fetchJson<Playlist>("/library/playlists", {
      method: "POST",
      body: JSON.stringify({ title, description, isPublic }),
    }, true),
  getPlaylist: (id: string) => fetchJson<Playlist>(`/library/playlists/${id}`, {}, true),
  getPlaylistDetail: (id: string) =>
    fetchJson<PlaylistDetail>(`/library/playlists/${id}/detail`, {}, true),
  addTracksToPlaylist: (playlistId: string, trackIds: string[]) =>
    fetchJson<Playlist>(`/library/playlists/${playlistId}/items`, {
      method: "POST",
      body: JSON.stringify({ trackIds }),
    }, true),
  removePlaylistItem: (playlistId: string, itemId: string) =>
    fetchJson<{ message: string }>(`/library/playlists/${playlistId}/items/${itemId}`, {
      method: "DELETE",
    }, true),
  reorderPlaylist: (playlistId: string, itemIds: string[]) =>
    fetchJson<{ message: string }>(`/library/playlists/${playlistId}/reorder`, {
      method: "POST",
      body: JSON.stringify({ itemIdsInOrder: itemIds }),
    }, true),

  // Follow
  follow: (targetType: string, targetId: string) =>
    fetchJson<{ message: string; following: boolean }>("/library/follow", {
      method: "POST",
      body: JSON.stringify({ targetType, targetId }),
    }, true),
  unfollow: (targetType: string, targetId: string) =>
    fetchJson<{ message: string; following: boolean }>(`/library/follow/${targetType}/${targetId}`, {
      method: "DELETE",
    }, true),
  isFollowing: (targetType: string, targetId: string) =>
    fetchJson<{ following: boolean }>(`/library/follow/${targetType}/${targetId}`, {}, true),

  getRecentlyPlayed: (limit = 50) =>
    fetchJson<Track[]>(`/library/recently-played?limit=${limit}`, {}, true),

  // Playback
  recordPlayStart: (trackId: string, context = "Direct", contextId?: string) =>
    fetchJson<{ message: string }>("/playback/start", {
      method: "POST",
      body: JSON.stringify({ trackId, context, contextId }),
    }, true),
  batchSyncPlays: (plays: Array<{ trackId: string; playedAt: string; durationPlayedMs: number; context: string; contextId?: string }>) =>
    fetchJson<{ message: string; synced: number; total: number }>("/playback/batch-sync", {
      method: "POST",
      body: JSON.stringify({ plays }),
    }, true),

  // Downloads (Premium only)
  getDownloadUrl: (trackId: string, quality = "Standard") =>
    fetchJson<DownloadUrlResponse>(`/library/downloads/${trackId}?quality=${quality}`, {}, true),
  recordDownload: (trackId: string) =>
    fetchJson<{ message: string; trackId: string; downloadedAt: string; expiresAt: string }>(`/library/downloads/${trackId}`, {
      method: "POST",
    }, true),
  getDownloadsList: () =>
    fetchJson<{ downloads: any[]; count: number }>("/library/downloads", {}, true),

  // Ads (Premium = no ads)
  getNextAd: () => fetchJson<{ ad: AdInfo | null; hasAd: boolean }>("/ads/next"),
  recordAdImpression: (adId: string, completed = true) =>
    fetchJson<{ message: string }>("/ads/impressions", {
      method: "POST",
      body: JSON.stringify({ adId, completed }),
    }, true),

  // V2: Recommendations
  getRecommendations: (limit = 10) =>
    fetchJson<Recommendation>(`/recommendations?limit=${limit}`, {}, true),

  // V2: Social
  getUserProfile: (userId: string) =>
    fetchJson<UserProfile>(`/social/users/${userId}`),
  getPublicPlaylists: (userId: string) =>
    fetchJson<Playlist[]>(`/social/users/${userId}/playlists`),
  getActivityFeed: (limit = 20) =>
    fetchJson<ActivityItem[]>(`/social/feed?limit=${limit}`, {}, true),
  getFollowingUsers: () =>
    fetchJson<UserProfile[]>(`/social/following`, {}, true),

  // V2: Notifications
  getNotifications: (limit = 20) =>
    fetchJson<NotificationItem[]>(`/notifications?limit=${limit}`, {}, true),
  getUnreadCount: () =>
    fetchJson<{ count: number }>("/notifications/unread-count", {}, true),
  markNotificationRead: (id: string) =>
    fetchJson<{ message: string }>(`/notifications/${id}/read`, { method: "POST" }, true),
  markAllNotificationsRead: () =>
    fetchJson<{ message: string }>("/notifications/read-all", { method: "POST" }, true),
};

export { API_BASE_URL };

/**
 * Nava API client — React Native compatible.
 * مشابه نسخهٔ وب ولی با AsyncStorage به‌جای localStorage.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";

const API_BASE_URL =
  Constants.expoConfig?.extra?.apiBaseUrl ?? "http://10.0.2.2:5045";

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

export interface Discover {
  newReleases: Album[];
  topTracks: Track[];
  genres: Genre[];
  moods: Mood[];
  trendingAlbums: Album[];
}

export interface Lyrics {
  trackId: string;
  trackTitle: string;
  plainLyrics: string | null;
  syncedLyrics: string | null;
  isSynced: boolean;
}

export interface LyricLine {
  timeMs: number;
  text: string;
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

export interface SearchResults {
  tracks: Track[];
  albums: Album[];
  artists: Artist[];
  totalCount: number;
}

export interface SearchSuggestion {
  text: string;
  type: string;
  id: string | null;
  subtitle: string | null;
}

export interface SearchHistoryItem {
  query: string;
  searchedAt: string;
}

// --- Token storage ---

export interface StoredAuth {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
  user: User;
}

const TOKEN_KEY = "nava_auth";

export async function getStoredAuth(): Promise<StoredAuth | null> {
  try {
    const raw = await AsyncStorage.getItem(TOKEN_KEY);
    return raw ? (JSON.parse(raw) as StoredAuth) : null;
  } catch {
    return null;
  }
}

export async function setStoredAuth(auth: StoredAuth): Promise<void> {
  await AsyncStorage.setItem(TOKEN_KEY, JSON.stringify(auth));
}

export async function clearStoredAuth(): Promise<void> {
  await AsyncStorage.removeItem(TOKEN_KEY);
}

// --- Fetch helper with auth ---

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  const stored = await getStoredAuth();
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
        await clearStoredAuth();
        return null;
      }
      const data = (await res.json()) as AuthResponse;
      await setStoredAuth({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        expiresAt: data.expiresAt,
        user: data.user,
      });
      return data.accessToken;
    } catch {
      await clearStoredAuth();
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
  const stored = await getStoredAuth();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init.headers as Record<string, string> ?? {}),
  };

  if (requireAuth && stored) {
    headers["Authorization"] = `Bearer ${stored.accessToken}`;
  }

  let res = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });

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
      // بدون body JSON
    }
    throw new Error(errorMsg);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

// --- API methods ---

export const api = {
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

  // Lyrics
  getLyrics: (trackId: string) =>
    fetchJson<Lyrics>(`/catalog/tracks/${trackId}/lyrics`),

  // Phase 5: Discovery
  getDiscover: (limit = 10) => fetchJson<Discover>(`/catalog/discover?limit=${limit}`),
  getTopTracks: (limit = 20) => fetchJson<Track[]>(`/catalog/tracks/top?limit=${limit}`),
  getTrending: (limit = 20) => fetchJson<Track[]>(`/search/trending?limit=${limit}`),

  // Phase 5: Search
  search: (q: string, page = 1, pageSize = 20) =>
    fetchJson<SearchResults>(`/search?q=${encodeURIComponent(q)}&page=${page}&pageSize=${pageSize}`),
  suggest: (q: string, limit = 8) =>
    fetchJson<SearchSuggestion[]>(`/search/suggest?q=${encodeURIComponent(q)}&limit=${limit}`),
  getSearchHistory: () => fetchJson<SearchHistoryItem[]>("/search/history", {}, true),
  clearSearchHistory: () =>
    fetchJson<{ message: string }>("/search/history", { method: "DELETE" }, true),

  // Library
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

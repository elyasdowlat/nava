/**
 * OfflineStore — مدیریت دانلود و پخش آفلاین در موبایل.
 * فقط برای اعضای Premium.
 *
 * فایل‌های صوتی در FileSystem.documentDirectory/samples/ ذخیره می‌شوند.
 * لیست دانلودها در AsyncStorage ذخیره می‌شود.
 */
import * as FileSystem from "expo-file-system";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_BASE_URL } from "./api";

const DOWNLOADS_KEY = "nava_downloads";
const SAMPLES_DIR = `${(FileSystem as any).documentDirectory ?? ""}samples/`;

export interface DownloadedTrack {
  trackId: string;
  title: string;
  artistName: string;
  durationMs: number;
  localUrl: string;
  downloadedAt: string;
  fileSize: number;
}

/**
 * دانلود یک ترک و ذخیره در فایل سیستم.
 */
export async function downloadTrack(
  trackId: string,
  remoteUrl: string,
  title: string,
  artistName: string,
  durationMs: number
): Promise<DownloadedTrack> {
  // اطمینان از وجود پوشه
  await FileSystem.makeDirectoryAsync(SAMPLES_DIR, { intermediates: true });

  const localUrl = `${SAMPLES_DIR}${trackId}.aac`;

  // اگر فایل از قبل وجود دارد، skip
  const existingInfo = await FileSystem.getInfoAsync(localUrl);
  if (existingInfo.exists) {
    const downloads = await getDownloads();
    const existing = downloads.find((d) => d.trackId === trackId);
    if (existing) return existing;
  }

  // دانلود فایل
  const fullUrl = remoteUrl.startsWith("/")
    ? `${API_BASE_URL}${remoteUrl}`
    : remoteUrl;

  const downloadResult = await FileSystem.downloadAsync(fullUrl, localUrl);

  if (!downloadResult || downloadResult.status !== 200) {
    throw new Error(`دانلود ناموفق: ${downloadResult?.status ?? "unknown"}`);
  }

  const dlInfo = await FileSystem.getInfoAsync(localUrl) as any;
  const fileSize = dlInfo?.size ?? 0;

  const entry: DownloadedTrack = {
    trackId,
    title,
    artistName,
    durationMs,
    localUrl,
    downloadedAt: new Date().toISOString(),
    fileSize,
  };

  // ذخیره در لیست دانلودها
  const downloads = await getDownloads();
  const filtered = downloads.filter((d) => d.trackId !== trackId);
  filtered.push(entry);
  await AsyncStorage.setItem(DOWNLOADS_KEY, JSON.stringify(filtered));

  return entry;
}

/**
 * حذف یک ترک دانلودشده.
 */
export async function removeDownload(trackId: string): Promise<void> {
  const downloads = await getDownloads();
  const entry = downloads.find((d) => d.trackId === trackId);

  if (entry) {
    try {
      await FileSystem.deleteAsync(entry.localUrl, { idempotent: true });
    } catch {
      // فایل ممکن است وجود نداشته باشد
    }
  }

  const filtered = downloads.filter((d) => d.trackId !== trackId);
  await AsyncStorage.setItem(DOWNLOADS_KEY, JSON.stringify(filtered));
}

/**
 * بررسی اینکه آیا یک ترک دانلودشده است.
 */
export async function isTrackDownloaded(trackId: string): Promise<boolean> {
  const downloads = await getDownloads();
  return downloads.some((d) => d.trackId === trackId);
}

/**
 * دریافت URL محلی برای پخش آفلاین (یا null اگر دانلود نشده).
 */
export async function getLocalAudioUrl(trackId: string): Promise<string | null> {
  const downloads = await getDownloads();
  const entry = downloads.find((d) => d.trackId === trackId);

  if (!entry) return null;

  // بررسی وجود فیزیکی فایل
  const fileInfo = await FileSystem.getInfoAsync(entry.localUrl);
  if (!fileInfo.exists) {
    // فایل حذف شده — از لیست هم پاک کن
    await removeDownload(trackId);
    return null;
  }

  return entry.localUrl;
}

/**
 * لیست تمام ترک‌های دانلودشده.
 */
export async function getDownloads(): Promise<DownloadedTrack[]> {
  try {
    const raw = await AsyncStorage.getItem(DOWNLOADS_KEY);
    return raw ? (JSON.parse(raw) as DownloadedTrack[]) : [];
  } catch {
    return [];
  }
}

/**
 * محاسبه فضای مصرف‌شده توسط دانلودها (به بایت).
 */
export async function getStorageUsage(): Promise<{ used: number; count: number }> {
  const downloads = await getDownloads();
  const used = downloads.reduce((sum, d) => sum + (d.fileSize || 0), 0);
  return { used, count: downloads.length };
}

/**
 * پاک‌کردن تمام دانلودها.
 */
export async function clearAllDownloads(): Promise<void> {
  const downloads = await getDownloads();
  for (const d of downloads) {
    try {
      await FileSystem.deleteAsync(d.localUrl, { idempotent: true });
    } catch {
      // ignore
    }
  }
  await AsyncStorage.removeItem(DOWNLOADS_KEY);
}

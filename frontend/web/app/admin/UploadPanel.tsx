"use client";

/**
 * پنل آپلود موزیک برای ادمین — بخش «آپلود موزیک» مدیریت کاتالوگ.
 *
 * جریان کار در یک فرم واحد:
 *   ۱) انتخاب فایل صوتی با drag & drop یا کلیک (خواندن خودکار مدت‌زمان)
 *   ۲) انتخاب هنرمند موجود یا ساخت هنرمند جدید در همان فرم
 *   ۳) انتخاب آلبوم موجود یا ساخت آلبوم جدید (با آپلود اختیاری کاور)
 *   ۴) مشخصات ترک: عنوان، شماره، متن ترانه، ژانر/حال‌وهوا
 *   ۵) آپلود فایل صوتی با کیفیت انتخابی و ثبت ترک در کاتالوگ
 *
 * تمام endpointهای استفاده‌شده (admin/catalog/*) روی سرور با
 * [Authorize(Roles = "Admin")] محافظت می‌شوند.
 */

import { useCallback, useRef, useState, type DragEvent, type FormEvent } from "react";
import { api, getStoredAuth, type AdminLookups } from "@/lib/api";
import { Button } from "@/components/ui/Button";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5045";

const QUALITIES = [
  { id: "Preview", label: "پیش‌نمایش (۶۴kbps)", bitrate: 64, codec: "aac" },
  { id: "Standard", label: "استاندارد (۱۲۸kbps)", bitrate: 128, codec: "aac" },
  { id: "High", label: "بالا (۳۲۰kbps)", bitrate: 320, codec: "aac" },
  { id: "Lossless", label: "بدون افت (FLAC)", bitrate: 1411, codec: "flac" },
] as const;

const inputClass =
  "w-full rounded-xl border border-border bg-bg px-3 py-2.5 text-sm text-fg placeholder:text-fg-subtle outline-none focus:border-accent/70 focus:ring-2 focus:ring-accent/20";

type ArtistMode = "existing" | "new";
type AlbumMode = "existing" | "new";

export default function UploadPanel({ onDone }: { onDone?: () => void }) {
  const [lookups, setLookups] = useState<AdminLookups>({ artists: [], albums: [], genres: [], moods: [] });
  const [loadingLookups, setLoadingLookups] = useState(false);

  // --- فایل صوتی ---
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<{ url: string; name: string; size: number } | null>(null);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [durationMs, setDurationMs] = useState(0);
  const [readingDuration, setReadingDuration] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- هنرمند / آلبوم ---
  const [artistMode, setArtistMode] = useState<ArtistMode>("existing");
  const [artistId, setArtistId] = useState("");
  const [newArtistName, setNewArtistName] = useState("");
  const [albumMode, setAlbumMode] = useState<AlbumMode>("existing");
  const [albumId, setAlbumId] = useState("");
  const [newAlbumTitle, setNewAlbumTitle] = useState("");
  const [newAlbumType, setNewAlbumType] = useState("Album");
  const [newAlbumReleaseDate, setNewAlbumReleaseDate] = useState(new Date().toISOString().slice(0, 10));
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverUrl, setCoverUrl] = useState("");
  const [uploadingCover, setUploadingCover] = useState(false);

  // --- ترک ---
  const [title, setTitle] = useState("");
  const [localizedTitle, setLocalizedTitle] = useState("");
  const [trackNumber, setTrackNumber] = useState(1);
  const [isExplicit, setIsExplicit] = useState(false);
  const [lyrics, setLyrics] = useState("");
  const [syncedLyrics, setSyncedLyrics] = useState("");
  const [quality, setQuality] = useState<(typeof QUALITIES)[number]["id"]>("Standard");
  const [genreIds, setGenreIds] = useState<string[]>([]);
  const [moodIds, setMoodIds] = useState<string[]>([]);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [createdTrackId, setCreatedTrackId] = useState("");

  const refreshLookups = useCallback(async () => {
    setLoadingLookups(true);
    try {
      setLookups(await api.adminLookups());
    } catch {
      /* بی‌اهمیت — کاربر می‌تواند دستی ادامه دهد */
    } finally {
      setLoadingLookups(false);
    }
  }, []);

  // --- خواندن خودکار مدت‌زمان از فایل انتخاب‌شده ---
  const readDuration = useCallback((file: File) => {
    setReadingDuration(true);
    const objectUrl = URL.createObjectURL(file);
    const probe = new Audio();
    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
      setReadingDuration(false);
    };
    probe.preload = "metadata";
    probe.src = objectUrl;
    probe.onloadedmetadata = () => {
      if (Number.isFinite(probe.duration) && probe.duration > 0) {
        setDurationMs(Math.round(probe.duration * 1000));
      }
      cleanup();
    };
    probe.onerror = cleanup;
  }, []);

  const acceptAudio = useCallback(
    (file: File | undefined | null) => {
      if (!file) return;
      if (!file.type.startsWith("audio/") && !/\.(mp3|aac|m4a|flac|wav|ogg)$/i.test(file.name)) {
        setError("فقط فایل‌های صوتی mp3، aac، m4a، flac، wav یا ogg پذیرفته می‌شود.");
        return;
      }
      if (file.size > 100 * 1024 * 1024) {
        setError("حجم فایل صوتی نباید بیش از ۱۰۰ مگابایت باشد.");
        return;
      }
      setError("");
      setAudioUrl(null);
      setAudioFile(file);
      readDuration(file);
    },
    [readDuration]
  );

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    acceptAudio(e.dataTransfer.files?.[0]);
  };

  const uploadAudio = useCallback(async (): Promise<string> => {
    if (!audioFile) throw new Error("فایل صوتی انتخاب نشده است.");
    setUploadingAudio(true);
    try {
      const uploaded = await api.adminUpload(audioFile, "audio");
      setAudioUrl(uploaded);
      return uploaded.url;
    } finally {
      setUploadingAudio(false);
    }
  }, [audioFile]);

  const uploadCover = useCallback(async (): Promise<string> => {
    if (!coverFile) return "";
    setUploadingCover(true);
    try {
      const uploaded = await api.adminUpload(coverFile, "cover");
      setCoverUrl(uploaded.url);
      return uploaded.url;
    } finally {
      setUploadingCover(false);
    }
  }, [coverFile]);

  /** فراخوانی مستقیم admin endpoints که شناسهٔ ساخته‌شده را برمی‌گرداند. */
  const adminPost = useCallback(async <T,>(path: string, body: unknown): Promise<T> => {
    const stored = getStoredAuth();
    const res = await fetch(`${API_BASE_URL}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(stored ? { Authorization: `Bearer ${stored.accessToken}` } : {}),
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error ?? `API ${res.status}`);
    }
    return (await res.json()) as T;
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!title.trim()) return setError("عنوان ترک الزامی است.");
    if (!audioFile && !audioUrl) return setError("انتخاب فایل صوتی الزامی است.");
    if (artistMode === "existing" && !artistId) return setError("هنرمند را انتخاب یا هنرمند جدید بسازید.");
    if (artistMode === "new" && !newArtistName.trim()) return setError("نام هنرمند جدید الزامی است.");
    if (albumMode === "existing" && !albumId) return setError("آلبوم را انتخاب یا آلبوم جدید بسازید.");
    if (albumMode === "new" && !newAlbumTitle.trim()) return setError("عنوان آلبوم جدید الزامی است.");
    if (albumMode === "new" && artistMode === "existing" && !artistId) return setError("برای آلبوم جدید ابتدا هنرمند را مشخص کنید.");
    if (durationMs < 1) return setError("مدت‌زمان ترک معتبر نیست — فایل را دوباره انتخاب یا مقدار را دستی وارد کنید.");

    setBusy(true);
    try {
      // ۱) هنرمند
      let resolvedArtistId = artistId;
      if (artistMode === "new") {
        const created = await adminPost<{ id: string }>("/admin/catalog/artists", {
          name: newArtistName.trim(),
          localizedName: "",
          bio: "",
          imageUrl: "",
        });
        resolvedArtistId = created.id;
      }

      // ۲) کاور (فقط آلبوم جدید)
      let resolvedCover = coverUrl;
      if (albumMode === "new" && coverFile && !resolvedCover) {
        resolvedCover = await uploadCover();
      }

      // ۳) آلبوم
      let resolvedAlbumId = albumId;
      if (albumMode === "new") {
        const created = await adminPost<{ id: string }>("/admin/catalog/albums", {
          artistId: resolvedArtistId,
          title: newAlbumTitle.trim(),
          localizedTitle: "",
          coverUrl: resolvedCover,
          releaseDate: new Date(`${newAlbumReleaseDate}T12:00:00Z`).toISOString(),
          type: newAlbumType,
          isExplicit: false,
        });
        resolvedAlbumId = created.id;
      }

      // ۴) فایل صوتی
      const manifestUrl = audioUrl ? audioUrl.url : await uploadAudio();
      const qualityInfo = QUALITIES.find((q) => q.id === quality) ?? QUALITIES[1];

      // ۵) ثبت ترک در کاتالوگ
      const createdTrack = await adminPost<{ id: string }>("/admin/catalog/tracks", {
        albumId: resolvedAlbumId,
        title: title.trim(),
        localizedTitle: localizedTitle.trim(),
        trackNumber,
        durationMs,
        isExplicit,
        previewUrl: quality === "Preview" ? manifestUrl : "",
        lyrics,
        syncedLyrics,
        audioFiles: [
          {
            quality: qualityInfo.id,
            manifestUrl,
            codec: qualityInfo.codec,
            bitrateKbps: qualityInfo.bitrate,
          },
        ],
        genreIds,
        moodIds,
      });

      setCreatedTrackId(createdTrack.id);
      setSuccess(`ترک «${title.trim()}» با موفقیت در کاتالوگ ثبت شد.`);
      void refreshLookups();
      onDone?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "ثبت ترک ناموفق بود.");
    } finally {
      setBusy(false);
    }
  };

  const resetForm = () => {
    setAudioFile(null);
    setAudioUrl(null);
    setDurationMs(0);
    setTitle("");
    setLocalizedTitle("");
    setTrackNumber(1);
    setIsExplicit(false);
    setLyrics("");
    setSyncedLyrics("");
    setGenreIds([]);
    setMoodIds([]);
    setCoverFile(null);
    setCoverUrl("");
    setError("");
    setSuccess("");
    setCreatedTrackId("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="rounded-2xl border border-border bg-bg-elevated">
      <div className="flex flex-col gap-4 border-b border-border p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold">آپلود موزیک</h2>
          <p className="mt-1 text-sm text-fg-muted">
            فایل صوتی را بارگذاری کنید، هنرمند و آلبوم را انتخاب یا بسازید و ترک را در کاتالوگ منتشر کنید.
          </p>
        </div>
        {loadingLookups && <span className="text-xs text-fg-subtle">به‌روزرسانی فهرست‌ها…</span>}
      </div>

      <form onSubmit={submit} className="space-y-6 p-5">
        {/* مرحله ۱ — فایل صوتی */}
        <section>
          <SectionTitle step="۱" title="فایل صوتی" hint="mp3، aac، m4a، flac، wav یا ogg تا ۱۰۰ مگابایت" />
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 py-8 text-center transition ${
              dragOver ? "border-accent bg-accent/10" : "border-border-strong hover:border-accent/60 hover:bg-bg-hover/40"
            }`}
          >
            <span className="text-3xl text-accent">⇪</span>
            {audioFile ? (
              <>
                <span className="text-sm font-medium text-fg">{audioFile.name}</span>
                <span className="text-xs text-fg-muted">
                  {(audioFile.size / 1024 / 1024).toFixed(1)} مگابایت
                  {audioUrl ? " — بارگذاری روی سرور انجام شد ✓" : uploadingAudio ? " — در حال بارگذاری…" : ""}
                </span>
              </>
            ) : (
              <>
                <span className="text-sm text-fg">فایل صوتی را اینجا رها کنید یا کلیک کنید</span>
                <span className="text-xs text-fg-subtle">مدت‌زمان ترک به‌طور خودکار از فایل خوانده می‌شود</span>
              </>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*,.flac,.m4a,.ogg,.wav"
              className="hidden"
              onChange={(e) => acceptAudio(e.target.files?.[0])}
            />
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-xs text-fg-muted">
                مدت‌زمان (ثانیه) {readingDuration ? "— در حال خواندن…" : "(خودکار، قابل ویرایش)"}
              </span>
              <input
                type="number"
                min="1"
                className={inputClass}
                value={durationMs ? Math.round(durationMs / 1000) : ""}
                onChange={(e) => setDurationMs(Number(e.target.value) * 1000)}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs text-fg-muted">کیفیت انتشار</span>
              <select className={inputClass} value={quality} onChange={(e) => setQuality(e.target.value as typeof quality)}>
                {QUALITIES.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>

        {/* مرحله ۲ — هنرمند */}
        <section>
          <SectionTitle step="۲" title="هنرمند" hint="از فهرست انتخاب کنید یا هنرمند جدید بسازید" />
          <ModeSwitch
            value={artistMode}
            onChange={(m) => setArtistMode(m as ArtistMode)}
            options={[
              { id: "existing", label: "هنرمند موجود" },
              { id: "new", label: "هنرمند جدید" },
            ]}
          />
          {artistMode === "existing" ? (
            <select className={`${inputClass} mt-3`} value={artistId} onChange={(e) => setArtistId(e.target.value)}>
              <option value="">انتخاب هنرمند…</option>
              {lookups.artists.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          ) : (
            <input
              className={`${inputClass} mt-3`}
              placeholder="نام هنرمند جدید — مثلاً همایون شجریان"
              maxLength={256}
              value={newArtistName}
              onChange={(e) => setNewArtistName(e.target.value)}
            />
          )}
        </section>

        {/* مرحله ۳ — آلبوم */}
        <section>
          <SectionTitle step="۳" title="آلبوم" hint="آلبوم موجود یا آلبوم جدید برای این ترک" />
          <ModeSwitch
            value={albumMode}
            onChange={(m) => setAlbumMode(m as AlbumMode)}
            options={[
              { id: "existing", label: "آلبوم موجود" },
              { id: "new", label: "آلبوم جدید" },
            ]}
          />
          {albumMode === "existing" ? (
            <select className={`${inputClass} mt-3`} value={albumId} onChange={(e) => setAlbumId(e.target.value)}>
              <option value="">انتخاب آلبوم…</option>
              {lookups.albums.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title} — {a.artistName}
                </option>
              ))}
            </select>
          ) : (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <input
                className={inputClass}
                placeholder="عنوان آلبوم جدید"
                maxLength={256}
                value={newAlbumTitle}
                onChange={(e) => setNewAlbumTitle(e.target.value)}
              />
              <select className={inputClass} value={newAlbumType} onChange={(e) => setNewAlbumType(e.target.value)}>
                <option value="Album">آلبوم</option>
                <option value="Ep">EP</option>
                <option value="Single">تک‌آهنگ</option>
              </select>
              <label className="block">
                <span className="mb-1.5 block text-xs text-fg-muted">تاریخ انتشار</span>
                <input
                  type="date"
                  className={inputClass}
                  value={newAlbumReleaseDate}
                  onChange={(e) => setNewAlbumReleaseDate(e.target.value)}
                />
              </label>
              <div>
                <span className="mb-1.5 block text-xs text-fg-muted">کاور (اختیاری)</span>
                <div className="flex items-center gap-3">
                  <label className="cursor-pointer rounded-xl border border-dashed border-border-strong px-4 py-2.5 text-xs text-fg-muted hover:border-accent hover:text-fg">
                    انتخاب تصویر
                    <input
                      className="hidden"
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => setCoverFile(e.target.files?.[0] ?? null)}
                    />
                  </label>
                  <span className="max-w-44 truncate text-xs text-fg-subtle">
                    {uploadingCover ? "در حال بارگذاری…" : coverUrl || (coverFile ? coverFile.name : "بدون کاور")}
                  </span>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* مرحله ۴ — مشخصات ترک */}
        <section>
          <SectionTitle step="۴" title="مشخصات ترک" hint="عنوان، شمارهٔ ترک و دسته‌بندی‌ها" />
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-xs text-fg-muted">عنوان ترک *</span>
              <input
                className={inputClass}
                required
                maxLength={256}
                placeholder="نام ترک"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs text-fg-muted">عنوان فارسی / جایگزین</span>
              <input
                className={inputClass}
                maxLength={256}
                placeholder="نام فارسی"
                value={localizedTitle}
                onChange={(e) => setLocalizedTitle(e.target.value)}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs text-fg-muted">شمارهٔ ترک در آلبوم</span>
              <input
                type="number"
                min="1"
                className={inputClass}
                value={trackNumber}
                onChange={(e) => setTrackNumber(Number(e.target.value))}
              />
            </label>
            <label className="flex items-end">
              <span className="flex items-center gap-3 rounded-xl bg-bg px-4 py-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={isExplicit}
                  onChange={(e) => setIsExplicit(e.target.checked)}
                  className="accent-violet-500"
                />
                دارای محتوای صریح
              </span>
            </label>
          </div>

          <ChipPicker
            title="ژانرها"
            options={lookups.genres}
            selected={genreIds}
            onChange={setGenreIds}
          />
          <ChipPicker
            title="حال‌وهوا"
            options={lookups.moods}
            selected={moodIds}
            onChange={setMoodIds}
          />

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-xs text-fg-muted">متن ترانه (اختیاری)</span>
              <textarea
                className={`${inputClass} min-h-24 resize-y`}
                value={lyrics}
                onChange={(e) => setLyrics(e.target.value)}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs text-fg-muted">متن همگام‌شده LRC (اختیاری)</span>
              <textarea
                dir="ltr"
                className={`${inputClass} min-h-24 resize-y font-mono text-xs`}
                placeholder="[00:00.00]متن خط اول"
                value={syncedLyrics}
                onChange={(e) => setSyncedLyrics(e.target.value)}
              />
            </label>
          </div>
        </section>

        {/* پیام‌ها */}
        {error && (
          <div className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">{error}</div>
        )}
        {success && (
          <div className="rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-success">
            <div className="flex flex-wrap items-center gap-3">
              <span>{success}</span>
              {createdTrackId && (
                <a href={`/track/${createdTrackId}`} className="text-accent underline" onClick={() => resetForm()}>
                  مشاهدهٔ صفحهٔ ترک
                </a>
              )}
              <button type="button" className="text-fg-muted underline" onClick={resetForm}>
                آپلود ترک بعدی
              </button>
            </div>
          </div>
        )}

        {/* دکمه‌ها */}
        <div className="flex items-center justify-between border-t border-border pt-5">
          <span className="text-[11px] text-fg-subtle">
            فایل روی سرور در <span dir="ltr">/uploads/audio</span> ذخیره و به ترک متصل می‌شود.
          </span>
          <Button type="submit" loading={busy || uploadingAudio || uploadingCover || readingDuration}>
            ⇪ بارگذاری و انتشار ترک
          </Button>
        </div>
      </form>
    </div>
  );
}

// --- اجزای کمکی ---

function SectionTitle({ step, title, hint }: { step: string; title: string; hint: string }) {
  return (
    <div className="mb-2 flex items-start gap-3">
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent-strong/20 text-xs font-bold text-accent">
        {step}
      </span>
      <div>
        <div className="text-sm font-semibold text-fg">{title}</div>
        <div className="text-xs text-fg-muted">{hint}</div>
      </div>
    </div>
  );
}

function ModeSwitch({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (value: string) => void;
  options: Array<{ id: string; label: string }>;
}) {
  return (
    <div className="inline-flex rounded-xl border border-border bg-bg p-1">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => onChange(o.id)}
          className={`rounded-lg px-4 py-1.5 text-xs transition ${
            value === o.id ? "bg-accent-strong text-white" : "text-fg-muted hover:text-fg"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function ChipPicker({
  title,
  options,
  selected,
  onChange,
}: {
  title: string;
  options: Array<{ id: string; name: string }>;
  selected: string[];
  onChange: (value: string[]) => void;
}) {
  return (
    <div className="mt-3">
      <div className="mb-2 text-xs text-fg-muted">{title}</div>
      <div className="flex min-h-12 flex-wrap gap-2 rounded-xl border border-border bg-bg p-2">
        {options.length ? (
          options.map((option) => (
            <label
              key={option.id}
              className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs transition ${
                selected.includes(option.id)
                  ? "bg-accent-strong/20 text-accent"
                  : "bg-bg-hover text-fg-muted hover:text-fg"
              }`}
            >
              <input
                className="sr-only"
                type="checkbox"
                checked={selected.includes(option.id)}
                onChange={(e) =>
                  onChange(e.target.checked ? [...selected, option.id] : selected.filter((id) => id !== option.id))
                }
              />
              {option.name}
            </label>
          ))
        ) : (
          <span className="self-center px-1 text-[11px] text-fg-subtle">دسته‌بندی موجود نیست</span>
        )}
      </div>
    </div>
  );
}

#!/usr/bin/env python3
"""
Nava — Sample Audio Generator
تولید فایل‌های صوتی نمونه با ffmpeg برای MVP.

استفاده:
    cd backend
    python3 scripts/generate-samples.py [--count 60]

فایل‌ها در wwwroot/samples/preview/ و wwwroot/samples/full/ ذخیره می‌شوند.
هر ترک یک ملودی منحصربه‌فرد با 3 sine wave با فرکانس‌های متفاوت دارد.
"""
import argparse
import os
import subprocess
import sys
import time

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW_DIR = os.path.join(BASE_DIR, "src", "Nava.Api", "wwwroot", "samples", "preview")
FULL_DIR = os.path.join(BASE_DIR, "src", "Nava.Api", "wwwroot", "samples", "full")


def generate_track(index: int, duration_sec: int, output_path: str, bitrate: int) -> None:
    """تولید یک ترک صوتی رویه‌ای با ffmpeg."""
    # فرکانس‌های منحصربه‌فرد برای هر ترک (الگوی harmonic)
    base_freq = 110 + (index * 23) % 400  # 110-510 Hz
    second_freq = base_freq * 1.5  # perfect fifth
    third_freq = base_freq * 2.0   # octave

    # اضافه‌کردن amplitude modulation برای تنوع
    tremolo_freq = 4 + (index % 6)  # 4-9 Hz tremolo

    filter_complex = (
        f"[0:a]volume=0.35,tremolo=f={tremolo_freq}:d=0.5[a];"
        f"[1:a]volume=0.25,tremolo=f={tremolo_freq * 1.3}:d=0.5[b];"
        f"[2:a]volume=0.15,tremolo=f={tremolo_freq * 0.7}:d=0.5[c];"
        f"[a][b][c]amix=inputs=3:duration=longest:normalize=0"
    )

    cmd = [
        "ffmpeg", "-y",
        "-f", "lavfi", "-t", str(duration_sec),
        "-i", f"sine=frequency={base_freq}:sample_rate=44100",
        "-f", "lavfi", "-t", str(duration_sec),
        "-i", f"sine=frequency={second_freq}:sample_rate=44100",
        "-f", "lavfi", "-t", str(duration_sec),
        "-i", f"sine=frequency={third_freq}:sample_rate=44100",
        "-filter_complex", filter_complex,
        "-c:a", "aac", "-b:a", f"{bitrate}k",
        "-ac", "2",  # stereo
        output_path,
    ]

    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        print(f"  ERROR generating {output_path}: {result.stderr[:200]}", file=sys.stderr)
        raise RuntimeError(f"ffmpeg failed for track {index}")


def main():
    parser = argparse.ArgumentParser(description="Generate sample audio for Nava MVP")
    parser.add_argument("--count", type=int, default=60, help="Number of tracks to generate (default: 60)")
    parser.add_argument("--preview-only", action="store_true", help="Generate only preview files")
    args = parser.parse_args()

    os.makedirs(PREVIEW_DIR, exist_ok=True)
    os.makedirs(FULL_DIR, exist_ok=True)

    count = max(1, min(args.count, 200))
    print(f"Generating {count} sample audio tracks...")
    print(f"  Preview dir: {PREVIEW_DIR}")
    print(f"  Full dir:    {FULL_DIR}")
    print()

    start = time.time()

    for i in range(1, count + 1):
        name = f"track-{i:03d}.aac"
        preview_path = os.path.join(PREVIEW_DIR, name)
        full_path = os.path.join(FULL_DIR, name)

        # Skip if already exists
        preview_exists = os.path.exists(preview_path)
        full_exists = os.path.exists(full_path)

        if preview_exists and (full_exists or args.preview_only):
            print(f"  [{i:3d}/{count}] {name} — already exists, skipping")
            continue

        # Duration: preview = 30s, full = 60-180s (varies per track)
        preview_duration = 30
        full_duration = 60 + (i * 17) % 120  # 60-179 seconds

        try:
            if not preview_exists:
                generate_track(i, preview_duration, preview_path, 64)
            if not full_exists and not args.preview_only:
                generate_track(i, full_duration, full_path, 128)

            preview_size = os.path.getsize(preview_path) // 1024
            full_size = os.path.getsize(full_path) // 1024 if not args.preview_only else 0
            print(f"  [{i:3d}/{count}] {name} — preview: {preview_size}KB" +
                  (f", full: {full_size}KB" if not args.preview_only else ""))
        except Exception as e:
            print(f"  [{i:3d}/{count}] FAILED: {e}", file=sys.stderr)
            # Continue with next track

    elapsed = time.time() - start
    print()
    print(f"Done! Generated {count} tracks in {elapsed:.1f}s")
    print()
    print("Files are served by the API at:")
    print(f"  /samples/preview/track-001.aac  (preview, 30s, 64kbps)")
    print(f"  /samples/full/track-001.aac     (full, 60-180s, 128kbps)")


if __name__ == "__main__":
    main()

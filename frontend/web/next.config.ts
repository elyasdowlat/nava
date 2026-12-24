import type { NextConfig } from "next";

const API_ORIGIN =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5045";

const nextConfig: NextConfig = {
  // cacheComponents و partialPrefetching برای MVP غیرفعال — صفحات dynamic
  // (با useParams) در prerendering خطا می‌دادند. در فاز بعدی با Suspense
  // boundaries فعال می‌شوند.
  cacheComponents: false,
  partialPrefetching: false,
  // برای پیش‌نمایش وب روی دامنه‌های غیر localhost در حالت dev
  allowedDevOrigins: ["localhost", "127.0.0.1", "0.0.0.0", "**.space-z.ai"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    // پروکسی API و فایل‌های صوتی/تصویری بک‌اند از طریق همان دامنهٔ وب —
    // رفع مشکل پخش بین‌دامنه‌ای (CORS/Range) فایل‌های /samples و /uploads.
    return [
      { source: "/api/:path*", destination: `${API_ORIGIN}/:path*` },
      { source: "/uploads/:path*", destination: `${API_ORIGIN}/uploads/:path*` },
      { source: "/samples/:path*", destination: `${API_ORIGIN}/samples/:path*` },
    ];
  },
};

export default nextConfig;

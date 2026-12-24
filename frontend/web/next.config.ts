import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // cacheComponents و partialPrefetching برای MVP غیرفعال — صفحات dynamic
  // (با useParams) در prerendering خطا می‌دادند. در فاز بعدی با Suspense
  // boundaries فعال می‌شوند.
  cacheComponents: false,
  partialPrefetching: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

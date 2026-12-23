import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // next/image: serve each photo resized for the device, as AVIF (WebP
  // fallback). The originals in /public are 2–4 MB; phones get ~50–150 KB.
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [50, 75],
    minimumCacheTTL: 2678400, // 31 days — /public photos rarely change
  },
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

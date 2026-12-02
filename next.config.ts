import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  turbopack: {
    root: path.join(__dirname),
  },
  // Server Actions default to a 1MB request body, which rejects most photo
  // uploads (employee photos, product images, banner backgrounds) before
  // they ever reach storeUpload()'s own 20MB check. Match that ceiling here.
  experimental: {
    serverActions: {
      bodySizeLimit: "20mb",
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "picsum.photos",
      },
      // Admin-uploaded photos (products, categories, employees, banners, …)
      // are stored on Vercel Blob, wildcarded since the store's subdomain is
      // account-specific and can change if the store is ever recreated.
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
      },
    ],
  },
  // Raw/source product assets (originals, videos, spec PDFs) live under this
  // folder for reference only — nothing in the app reads it at runtime. A few
  // routes do a dynamic fs.readFile() against public/ (see lib/upload.ts,
  // lib/design/ai-render.ts, lib/design/analyzer.ts) for the local-dev upload
  // fallback, which makes Next's file tracer conservatively bundle all of
  // public/ into those functions' serverless output. Excluding this folder
  // keeps it out of that trace so deployed function size stays under Vercel's
  // 250MB cap without needing to move or delete the folder.
  outputFileTracingExcludes: {
    "*": [
      "./public/products/**",
      "./public/models/**",
      "./public/uploads/**",
      "./public/Product Photos (1)/**",
    ],
  },
};

export default nextConfig;

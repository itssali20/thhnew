/**
 * Canonical public site URL, used for SEO metadata (metadataBase, sitemap,
 * canonical URLs, structured data). Override with NEXT_PUBLIC_SITE_URL in
 * production; falls back to the auth URL, then the brand domain.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  process.env.AUTH_URL ??
  "https://www.thhliving.com"
).replace(/\/$/, "");

export const SITE_NAME = "THH Living";
export const SITE_TAGLINE = "Outdoor Living. Refined.";
export const INSTAGRAM_URL = "https://www.instagram.com/thhliving";

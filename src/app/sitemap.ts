import type { MetadataRoute } from "next";
import { getVisibleProducts } from "@/lib/db-product";
import { SITE_URL } from "@/lib/site";

/** Public, indexable routes, excludes admin, account, checkout and API areas. */
const STATIC_PATHS: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] }[] = [
  { path: "/", priority: 1.0, changeFrequency: "weekly" },
  { path: "/collections", priority: 0.9, changeFrequency: "weekly" },
  { path: "/collections/rgb", priority: 0.6, changeFrequency: "weekly" },
  { path: "/about", priority: 0.6, changeFrequency: "monthly" },
  { path: "/membership", priority: 0.6, changeFrequency: "monthly" },
  { path: "/trade", priority: 0.6, changeFrequency: "monthly" },
  { path: "/designers", priority: 0.5, changeFrequency: "monthly" },
  { path: "/design", priority: 0.6, changeFrequency: "monthly" },
  { path: "/concierge", priority: 0.4, changeFrequency: "monthly" },
  { path: "/journal", priority: 0.5, changeFrequency: "weekly" },
  { path: "/warranty", priority: 0.5, changeFrequency: "monthly" },
  { path: "/warranty/policy", priority: 0.4, changeFrequency: "monthly" },
  { path: "/warranty/terms", priority: 0.3, changeFrequency: "yearly" },
  { path: "/shipping", priority: 0.4, changeFrequency: "monthly" },
  { path: "/returns", priority: 0.4, changeFrequency: "monthly" },
  { path: "/contact", priority: 0.5, changeFrequency: "monthly" },
  { path: "/track-order", priority: 0.4, changeFrequency: "monthly" },
  { path: "/search", priority: 0.3, changeFrequency: "monthly" },
  { path: "/privacy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/terms", priority: 0.3, changeFrequency: "yearly" },
  { path: "/accessibility", priority: 0.3, changeFrequency: "yearly" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = STATIC_PATHS.map((p) => ({
    url: `${SITE_URL}${p.path}`,
    lastModified: now,
    changeFrequency: p.changeFrequency,
    priority: p.priority,
  }));

  // Excludes deleted (soft-deleted static, hard-deleted DB-only) products, a
  // deleted product's URL must never be submitted to search engines, that
  // just sends crawlers to a 404. Also includes admin-created products for
  // the first time, they were previously missing from the sitemap entirely.
  // viewerTier: null (not undefined), a crawler is never signed in, and an
  // Early Access product must never be submitted to search engines while
  // it's still meant to be undiscoverable.
  const visibleProducts = await getVisibleProducts(null);
  const productEntries: MetadataRoute.Sitemap = visibleProducts.map((p) => ({
    url: `${SITE_URL}/products/${p.id}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...staticEntries, ...productEntries];
}

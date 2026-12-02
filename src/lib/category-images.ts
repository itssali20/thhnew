// Fallback editorial imagery per category slug, used only until an admin
// uploads a real photo for that category (Admin -> Categories). Shared
// between the homepage grid and the admin panel so the admin always sees
// exactly what's currently live, not just what's been explicitly uploaded.
export const CATEGORY_FALLBACK_IMAGES: Record<string, string> = {
  outdoor: "/scenes/entryway.jpg", // luxury entry with outdoor wall fixtures
  indoor: "/indoor-lighting.webp",
  landscape: "/products/landscape-path-light/1.jpg",
  fans: "/cealingfans.webp",
  smart: "/scenes/pool.jpg", // RGBW smart pool lighting installation
  power: "/products/landscape-lighting-kit/1.jpg",
  // Kitchen & Bath. Curated stand-ins until the department's own product/
  // lifestyle photography is uploaded through Admin -> Categories, an admin
  // upload always wins (see resolveCategoryImage), so these never need
  // editing again once real photos exist.
  "kitchen-bath": "/kitchen-bath/hero.jpg",
  "kitchen-sinks": "/kitchen-bath/kitchen-sinks.jpg",
  "kitchen-faucets": "/kitchen-bath/kitchen-faucets.jpg",
  "bathroom-faucets": "/kitchen-bath/bathroom-faucets.jpg",
  "shower-systems": "/kitchen-bath/shower-systems.jpg",
  "handheld-showers": "/kitchen-bath/handheld-showers.jpg",
  "bathroom-accessories": "/kitchen-bath/bathroom-accessories.jpg",
};
export const GENERIC_CATEGORY_IMAGE = "/house.png";

/** The photo actually shown for a category right now: admin upload, then the curated fallback, then a generic shot. */
export function resolveCategoryImage(slug: string, dbImage: string | null | undefined): string {
  return dbImage || CATEGORY_FALLBACK_IMAGES[slug] || GENERIC_CATEGORY_IMAGE;
}

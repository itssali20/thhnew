import "server-only";
import { db } from "@/lib/db";

/**
 * Kitchen & Bath, a full THH Living department alongside the lighting
 * collections rather than a category inside them.
 *
 * The department and its categories are seeded into the same admin-managed
 * CategoryNode tree the rest of the site already runs on, so everything that
 * reads that tree (header mega-menu, footer, /collections filter tabs and
 * listing pages) picks Kitchen & Bath up with no further code. That is also
 * why this file only *seeds* the starting six: adding a seventh category
 * later is an admin-panel action (Admin -> Categories -> New), not a code
 * change, and it will appear on the landing page and in the nav on its own.
 */

export const KITCHEN_BATH_SLUG = "kitchen-bath";
export const KITCHEN_BATH_LABEL = "Kitchen & Bath";

/** The starting categories. Order here is the order they're shown in. */
export const KITCHEN_BATH_CATEGORIES: {
  slug: string;
  name: string;
  /** Short editorial line under the tile on the landing page. */
  blurb: string;
}[] = [
  {
    slug: "kitchen-sinks",
    name: "Kitchen Sinks",
    blurb: "Workstation and undermount basins in hand-finished stainless and fireclay.",
  },
  {
    slug: "kitchen-faucets",
    name: "Kitchen Faucets",
    blurb: "Pull-down, bridge and pot-filler profiles engineered for daily use.",
  },
  {
    slug: "bathroom-faucets",
    name: "Bathroom Faucets",
    blurb: "Single-hole, widespread and wall-mount sets with precision cartridges.",
  },
  {
    slug: "shower-systems",
    name: "Shower Systems",
    blurb: "Rainfall heads, thermostatic valves and complete pressure-balanced systems.",
  },
  {
    slug: "handheld-showers",
    name: "Handheld Showers",
    blurb: "Multi-function wands, slide bars and hoses in matching finishes.",
  },
  {
    slug: "bathroom-accessories",
    name: "Bathroom Accessories",
    blurb: "Towel bars, rings, robe hooks and paper holders that complete the suite.",
  },
];

export type KitchenBathCategory = {
  id: string;
  name: string;
  slug: string;
  href: string;
  image: string | null;
  blurb: string;
};

/**
 * Create the Kitchen & Bath department and its categories if they don't exist
 * yet. Safe to call on every request/build, and safe to re-run after an admin
 * has renamed, reordered, re-imaged or deactivated any of them: `update: {}`
 * means an existing row is left exactly as the admin left it.
 *
 * Uses upsert rather than a read-then-create because this runs concurrently.
 * A production build prerenders ~111 pages across parallel workers and every
 * one of them renders <Header />, so they all reach this at the same moment,
 * all see the department missing, and all try to create it. Checking first
 * loses that race and the losers die on the slug unique constraint, taking
 * the build with them. Upsert is a single statement and the unique index on
 * `slug` is what actually guarantees correctness here.
 */
export async function ensureKitchenBathTaxonomy(): Promise<void> {
  // Ordered after the existing lighting categories so the department reads as
  // the newest one rather than displacing the core catalog in the mega-menu.
  // Only consulted when the row is actually created.
  const lastOrder = await db.categoryNode.aggregate({
    where: { parentId: null },
    _max: { order: true },
  });

  const department = await db.categoryNode.upsert({
    where: { slug: KITCHEN_BATH_SLUG },
    update: {},
    create: {
      name: KITCHEN_BATH_LABEL,
      slug: KITCHEN_BATH_SLUG,
      parentId: null,
      order: (lastOrder._max.order ?? 0) + 1,
    },
  });

  await Promise.all(
    KITCHEN_BATH_CATEGORIES.map((category, index) =>
      db.categoryNode.upsert({
        where: { slug: category.slug },
        update: {},
        create: {
          name: category.name,
          slug: category.slug,
          parentId: department.id,
          order: index,
        },
      })
    )
  );
}

/**
 * The department's live categories for the landing page: whatever is active
 * in the CategoryNode tree right now, in admin order, including any added
 * after launch. Falls back to the seed list's blurb for copy, a category
 * created later simply shows without one rather than blocking the build.
 */
export async function getKitchenBathCategories(): Promise<KitchenBathCategory[]> {
  const department = await db.categoryNode.findUnique({
    where: { slug: KITCHEN_BATH_SLUG },
    select: { id: true },
  });
  if (!department) return [];

  const children = await db.categoryNode.findMany({
    where: { parentId: department.id, active: true },
    orderBy: { order: "asc" },
  });

  const blurbBySlug = new Map(KITCHEN_BATH_CATEGORIES.map((c) => [c.slug, c.blurb]));

  return children.map((child) => ({
    id: child.id,
    name: child.name,
    slug: child.slug,
    href: `/collections?category=${KITCHEN_BATH_SLUG}&sub=${child.slug}`,
    image: child.image,
    blurb: blurbBySlug.get(child.slug) ?? "",
  }));
}

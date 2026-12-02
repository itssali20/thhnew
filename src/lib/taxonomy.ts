import "server-only";
import { db } from "@/lib/db";
import { ensureKitchenBathTaxonomy, KITCHEN_BATH_SLUG } from "@/lib/kitchen-bath";

export type FlatCategoryNode = {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  active: boolean;
  depth: number;
};

/** Flatten a parent/child category list (any depth) into ordered, indented rows. */
export function flattenCategoryTree(
  nodes: { id: string; name: string; slug: string; parentId: string | null; order: number; active: boolean }[]
): FlatCategoryNode[] {
  const byParent = new Map<string | null, typeof nodes>();
  for (const n of nodes) {
    const list = byParent.get(n.parentId) ?? [];
    list.push(n);
    byParent.set(n.parentId, list);
  }
  for (const list of byParent.values()) list.sort((a, b) => a.order - b.order);

  const out: FlatCategoryNode[] = [];
  function walk(parentId: string | null, depth: number) {
    for (const n of byParent.get(parentId) ?? []) {
      out.push({ id: n.id, name: n.name, slug: n.slug, parentId: n.parentId, active: n.active, depth });
      walk(n.id, depth + 1);
    }
  }
  walk(null, 0);
  return out;
}

export type NavCategory = {
  id: string;
  name: string;
  slug: string;
  href: string;
  /** Admin-uploaded homepage tile photo, null falls back to a curated/static image. */
  image: string | null;
  children: { id: string; name: string; slug: string; href: string }[];
};

/**
 * One-shot guard for the Kitchen & Bath backfill below. A production build
 * prerenders every page in the same worker process, and each renders
 * <Header />, so without this the seed would be attempted ~40 times per
 * worker. Once the department exists (or we've written it once), no page
 * render touches it again.
 */
let kitchenBathChecked = false;

/**
 * Create the Kitchen & Bath department the first time it's needed, so it
 * appears in the nav/footer immediately on release rather than only after an
 * admin runs the taxonomy import or someone opens /kitchen-bath. A failure
 * here must never take a page down with it: the nav simply renders without
 * the department, and the next render tries again.
 */
async function backfillKitchenBathOnce(present: boolean): Promise<boolean> {
  if (kitchenBathChecked || present) {
    kitchenBathChecked = true;
    return false;
  }
  try {
    await ensureKitchenBathTaxonomy();
    kitchenBathChecked = true;
    return true;
  } catch (err) {
    console.error("[taxonomy] Kitchen & Bath backfill failed:", err);
    return false;
  }
}

/** Active top-level categories with their active children, for the mega-menu and collection filter tabs. */
export async function getNavCategories(): Promise<NavCategory[]> {
  let nodes = await db.categoryNode.findMany({
    where: { active: true },
    orderBy: { order: "asc" },
  });

  // An admin who deactivates the department leaves the row in place, so this
  // checks existence (via the seeded slug) rather than re-creating something
  // that was deliberately switched off.
  const seeded = await backfillKitchenBathOnce(
    nodes.some((n) => n.slug === KITCHEN_BATH_SLUG)
  );
  if (seeded) {
    nodes = await db.categoryNode.findMany({
      where: { active: true },
      orderBy: { order: "asc" },
    });
  }

  const byParent = new Map<string | null, typeof nodes>();
  for (const n of nodes) {
    const list = byParent.get(n.parentId) ?? [];
    list.push(n);
    byParent.set(n.parentId, list);
  }
  const mains = byParent.get(null) ?? [];
  return mains.map((m) => ({
    id: m.id,
    name: m.name,
    slug: m.slug,
    href: `/collections?category=${m.slug}`,
    image: m.image,
    children: (byParent.get(m.id) ?? []).map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      href: `/collections?category=${m.slug}&sub=${c.slug}`,
    })),
  }));
}

/** Active Shop-by-Space tags, ordered. */
export async function getActiveSpaces() {
  const spaces = await db.space.findMany({ where: { active: true }, orderBy: { order: "asc" } });
  return spaces.map((s) => ({ id: s.id, name: s.name, slug: s.slug, href: `/collections?space=${s.slug}` }));
}

/** Active Collections, ordered. */
export async function getActiveCollections() {
  const collections = await db.collection.findMany({ where: { active: true }, orderBy: { order: "asc" } });
  return collections.map((c) => ({ id: c.id, name: c.name, slug: c.slug, href: `/collections?collection=${c.slug}` }));
}

/** Active Styles, ordered. */
export async function getActiveStyles() {
  const styles = await db.style.findMany({ where: { active: true }, orderBy: { order: "asc" } });
  return styles.map((s) => ({ id: s.id, name: s.name, slug: s.slug, href: `/collections?style=${s.slug}` }));
}

export type ProductTaxonomyTags = {
  categorySlugs: string[];
  spaceSlugs: string[];
  collectionSlugs: string[];
  styleSlugs: string[];
};

/**
 * Every product's dynamic taxonomy assignments, keyed by DB Product.slug (the
 * same slug used as the static catalog's product id), used to filter the
 * storefront's product grid by admin-assigned category/space/collection/style.
 */
export async function getProductTaxonomyMap(): Promise<Record<string, ProductTaxonomyTags>> {
  const products = await db.product.findMany({
    select: {
      slug: true,
      categoryLinks: { select: { category: { select: { slug: true } } } },
      spaceLinks: { select: { space: { select: { slug: true } } } },
      collectionLinks: { select: { collection: { select: { slug: true } } } },
      styleLinks: { select: { style: { select: { slug: true } } } },
    },
  });

  const map: Record<string, ProductTaxonomyTags> = {};
  for (const p of products) {
    map[p.slug] = {
      categorySlugs: p.categoryLinks.map((l) => l.category.slug),
      spaceSlugs: p.spaceLinks.map((l) => l.space.slug),
      collectionSlugs: p.collectionLinks.map((l) => l.collection.slug),
      styleSlugs: p.styleLinks.map((l) => l.style.slug),
    };
  }
  return map;
}

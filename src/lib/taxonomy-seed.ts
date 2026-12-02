import "server-only";
import { db } from "@/lib/db";
import { products as staticProducts, CATEGORY_LABELS, hasRgbVariant, type Category } from "@/data/products";
import { MAIN_COLLECTIONS, SHOP_BY_SPACE } from "@/constants/navigation";
import { ensureKitchenBathTaxonomy } from "@/lib/kitchen-bath";

/**
 * One-time (idempotent) migration from the old hardcoded taxonomy, the
 * `Category` enum, `navigation.ts`'s hand-written nav arrays, and each static
 * product's category/subcategory/spaces/featured fields, into the new
 * admin-managed CategoryNode/Space/Collection/Style tables and their product
 * join tables. Safe to re-run: every create is guarded by an existence check,
 * and re-running only adds join rows that don't already exist.
 *
 * This is the bridge that lets the *existing* catalog keep working under
 * the new dynamic system without hand-editing 20+ products in the admin UI.
 * New products going forward are tagged directly through the admin panel.
 */

const STARTER_STYLES = ["Modern", "Traditional", "Coastal", "Farmhouse", "Minimalist", "Transitional"];

function slugFromHref(href: string): string | null {
  const match = href.match(/[?&]sub=([^&]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

export type TaxonomySeedResult = {
  categoriesCreated: number;
  spacesCreated: number;
  collectionsCreated: number;
  stylesCreated: number;
  productLinksCreated: number;
};

export async function seedTaxonomyFromLegacyData(): Promise<TaxonomySeedResult> {
  let categoriesCreated = 0;
  let spacesCreated = 0;
  let collectionsCreated = 0;
  let stylesCreated = 0;
  let productLinksCreated = 0;

  // ── 1. Main categories + subcategories, from CATEGORY_LABELS + MAIN_COLLECTIONS ──
  const categoryIdBySlug = new Map<string, string>();
  const subcategoryIdBySlug = new Map<string, string>();

  let mainOrder = 0;
  for (const [slug, label] of Object.entries(CATEGORY_LABELS) as [Category, string][]) {
    let node = await db.categoryNode.findUnique({ where: { slug } });
    if (!node) {
      node = await db.categoryNode.create({
        data: { name: label, slug, parentId: null, order: mainOrder },
      });
      categoriesCreated++;
    }
    categoryIdBySlug.set(slug, node.id);
    mainOrder++;
  }

  for (const group of MAIN_COLLECTIONS) {
    const parentId = categoryIdBySlug.get(group.category);
    if (!parentId) continue;
    let subOrder = 0;
    const seenInGroup = new Set<string>();
    for (const item of group.items) {
      const subSlug = slugFromHref(item.href);
      if (!subSlug || seenInGroup.has(subSlug)) continue; // skip non-subcategory or duplicate nav entries
      seenInGroup.add(subSlug);
      let child = await db.categoryNode.findUnique({ where: { slug: subSlug } });
      if (!child) {
        child = await db.categoryNode.create({
          data: { name: item.label, slug: subSlug, parentId, order: subOrder },
        });
        categoriesCreated++;
      }
      subcategoryIdBySlug.set(subSlug, child.id);
      subOrder++;
    }
  }

  // ── 2. Spaces, from SHOP_BY_SPACE ──
  const spaceIdBySlug = new Map<string, string>();
  let spaceOrder = 0;
  for (const s of SHOP_BY_SPACE) {
    let space = await db.space.findUnique({ where: { slug: s.slug } });
    if (!space) {
      space = await db.space.create({ data: { name: s.label, slug: s.slug, order: spaceOrder } });
      spacesCreated++;
    }
    spaceIdBySlug.set(s.slug, space.id);
    spaceOrder++;
  }

  // ── 3. Collections, from the fixed featured tags + the RGB collection ──
  const COLLECTION_SEED: { slug: string; name: string }[] = [
    { slug: "new-arrivals", name: "New Arrivals" },
    { slug: "best-sellers", name: "Best Sellers" },
    { slug: "premium", name: "Premium Collection" },
    { slug: "professional", name: "Professional Series" },
    { slug: "rgb-collection", name: "RGB Collection" },
  ];
  const collectionIdBySlug = new Map<string, string>();
  let collectionOrder = 0;
  for (const c of COLLECTION_SEED) {
    let collection = await db.collection.findUnique({ where: { slug: c.slug } });
    if (!collection) {
      collection = await db.collection.create({ data: { name: c.name, slug: c.slug, order: collectionOrder } });
      collectionsCreated++;
    }
    collectionIdBySlug.set(c.slug, collection.id);
    collectionOrder++;
  }

  // ── 4. Styles, no legacy data maps to this; seed a starter list only ──
  let styleOrder = 0;
  for (const name of STARTER_STYLES) {
    const slug = name.toLowerCase();
    const existing = await db.style.findUnique({ where: { slug } });
    if (!existing) {
      await db.style.create({ data: { name, slug, order: styleOrder } });
      stylesCreated++;
    }
    styleOrder++;
  }

  // ── 5. Backfill product ↔ taxonomy links from each static product's legacy fields ──
  const dbProducts = await db.product.findMany({ select: { id: true, slug: true } });
  const dbIdBySlug = new Map(dbProducts.map((p) => [p.slug, p.id]));

  for (const p of staticProducts) {
    const productId = dbIdBySlug.get(p.id);
    if (!productId) continue; // product hasn't been synced to the DB yet

    const categoryIds = new Set<string>();
    const mainId = categoryIdBySlug.get(p.category);
    if (mainId) categoryIds.add(mainId);
    const subId = subcategoryIdBySlug.get(p.subcategory);
    if (subId) categoryIds.add(subId);
    // Legacy quirk: "Smart Lighting" was a virtual tab (any product flagged
    // `smart: true`, regardless of its real category) rather than a category
    // of its own. Preserve that behavior by also tagging the real "smart"
    // CategoryNode so nothing disappears from that tab after migration.
    if (p.smart) {
      const smartId = categoryIdBySlug.get("smart");
      if (smartId) categoryIds.add(smartId);
    }

    for (const categoryId of categoryIds) {
      const exists = await db.productCategory.findUnique({
        where: { productId_categoryId: { productId, categoryId } },
      });
      if (!exists) {
        await db.productCategory.create({ data: { productId, categoryId } });
        productLinksCreated++;
      }
    }

    for (const spaceSlug of p.spaces) {
      const spaceId = spaceIdBySlug.get(spaceSlug);
      if (!spaceId) continue;
      const exists = await db.productSpace.findUnique({
        where: { productId_spaceId: { productId, spaceId } },
      });
      if (!exists) {
        await db.productSpace.create({ data: { productId, spaceId } });
        productLinksCreated++;
      }
    }

    const collectionSlugs = new Set<string>(p.featured ?? []);
    if (hasRgbVariant(p)) collectionSlugs.add("rgb-collection");
    for (const cSlug of collectionSlugs) {
      const collectionId = collectionIdBySlug.get(cSlug);
      if (!collectionId) continue;
      const exists = await db.productCollection.findUnique({
        where: { productId_collectionId: { productId, collectionId } },
      });
      if (!exists) {
        await db.productCollection.create({ data: { productId, collectionId } });
        productLinksCreated++;
      }
    }
  }

  // Kitchen & Bath, a department rather than a lighting category, so its tree
  // is defined in its own module. Seeded here too so one "Import Taxonomy" run
  // in the admin brings the whole storefront taxonomy up to date.
  await ensureKitchenBathTaxonomy();

  return { categoriesCreated, spacesCreated, collectionsCreated, stylesCreated, productLinksCreated };
}

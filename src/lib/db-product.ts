import "server-only";
import type { Product as DbProductRow, VipTier } from "@prisma/client";
import type { Product, Finish, Spec, ProductStory, ProductVariant, FeaturedTag, SpaceSlug } from "@/data/products";
import { products } from "@/data/products";
import { db } from "@/lib/db";
import { TIER_ORDER } from "@/lib/loyalty-constants";

/**
 * Products created directly in the admin panel (Admin -> Products -> New
 * Product) only ever get a row here, they have no entry in the static
 * catalog file. Every storefront page that reads `products` from
 * "@/data/products" is blind to them unless it also checks here, this is
 * the "no entry in the static file" half of the storefront, the DB-driven
 * counterpart to product-meta.ts's "admin overrides for an existing static
 * product" half.
 */
function dbRowToProduct(row: DbProductRow): Product {
  return {
    id: row.slug,
    name: row.name,
    subtitle: row.subtitle ?? undefined,
    material: row.material,
    price: Number(row.price),
    comparePrice: row.comparePrice != null ? Number(row.comparePrice) : undefined,
    shortDescription: row.shortDescription ?? undefined,
    description: row.description ?? undefined,
    keyFeatures: row.keyFeatures,
    installation: row.installation ?? undefined,
    whatsIncluded: row.whatsIncluded,
    warranty: row.warranty ?? undefined,
    seoTitle: row.seoTitle ?? undefined,
    seoDescription: row.seoDescription ?? undefined,
    image: row.image,
    gallery: row.gallery,
    category: row.category,
    subcategory: row.subcategory,
    subcategoryLabel: row.subcategoryLabel,
    spaces: row.spaces as SpaceSlug[],
    smart: row.smart,
    series: row.series ?? undefined,
    model: row.model ?? undefined,
    isNew: row.isNew,
    bestSeller: row.bestSeller,
    featured: row.featured as FeaturedTag[],
    finishes: (row.finishes as unknown as Finish[] | null) ?? undefined,
    specs: (row.specs as unknown as Spec[] | null) ?? undefined,
    story: (row.story as unknown as ProductStory | null) ?? undefined,
    variants: (row.sizes as unknown as ProductVariant[] | null) ?? undefined,
    minTier: row.minTier ?? undefined,
    earlyAccess: row.earlyAccess,
    // isCertified is intentionally not mapped here, it's a
    // product-meta.ts/DB-page-level concept (see getProductMeta), not part
    // of the static Product shape.
  };
}

/**
 * True when a viewer at `viewerTier` (null = guest/not signed in, treated as
 * below every gated tier) is allowed to see a row that's still in Early
 * Access. A row with earlyAccess false, or no minTier set, is always
 * visible, that's the normal/default state for every product.
 */
function isVisibleToTier(row: { earlyAccess: boolean; minTier: VipTier | null }, viewerTier: VipTier | null): boolean {
  if (!row.earlyAccess || !row.minTier) return true;
  if (!viewerTier) return false;
  return TIER_ORDER.indexOf(viewerTier) >= TIER_ORDER.indexOf(row.minTier);
}

const staticIds = new Set(products.map((p) => p.id));

/**
 * Every admin-created product with no static catalog entry, mapped to the same
 * shape. Newest first, so a product added today leads the listing instead of
 * trailing the whole static catalog. Excludes soft-deleted rows, same as
 * getVisibleProducts below.
 *
 * `viewerTier` (null for a guest/signed-out visitor) additionally excludes
 * any row still in Early Access that this viewer doesn't qualify for yet.
 * Only DB-created products can be Early Access, the static catalog has no
 * runtime data for it, so that half of the storefront is never filtered.
 * Pass viewerTier: undefined (not null) from admin/internal code that must
 * always see every product regardless of who's asking.
 */
export async function getDbOnlyProducts(viewerTier?: VipTier | null): Promise<Product[]> {
  const rows = await db.product.findMany({
    where: { slug: { notIn: [...staticIds] }, deletedAt: null },
    orderBy: { createdAt: "desc" },
  });
  const visible = viewerTier === undefined ? rows : rows.filter((r) => isVisibleToTier(r, viewerTier));
  return visible.map(dbRowToProduct);
}

/**
 * A product by slug, checking the static catalog first (the common case,
 * zero DB cost), then falling back to a DB-only product. Returns null if it
 * exists in neither, if it's been soft-deleted, or if it's an Early Access
 * product this viewer doesn't qualify for, the caller should 404 in every
 * case, a below-tier visitor hitting the direct URL must see the same
 * nothing as one who never knew it existed.
 *
 * A static-catalog product's DB row is checked even on the static-match path,
 * "delete" for one of those products can't remove it from the hardcoded file,
 * so it's marked deletedAt instead (see deleteProduct in actions/admin.ts),
 * and every lookup has to honor that or the product effectively can't be
 * deleted at all.
 */
export async function getProductBySlugAnySource(
  slug: string,
  viewerTier?: VipTier | null
): Promise<Product | null> {
  const staticMatch = products.find((p) => p.id === slug);
  if (staticMatch) {
    const row = await db.product.findUnique({ where: { slug }, select: { deletedAt: true } });
    return row?.deletedAt ? null : staticMatch;
  }

  const row = await db.product.findUnique({ where: { slug } });
  if (!row || row.deletedAt) return null;
  if (viewerTier !== undefined && !isVisibleToTier(row, viewerTier)) return null;
  return dbRowToProduct(row);
}

/**
 * THE list every storefront surface should read from instead of importing
 * `products` from "@/data/products" directly, the static catalog filtered to
 * drop anything an admin has soft-deleted, plus every DB-only product.
 * Admin-created products lead, newest first, matching getDbOnlyProducts.
 *
 * `viewerTier` (null for guest, undefined for admin/internal callers that
 * must see everything) is forwarded to getDbOnlyProducts to additionally
 * exclude Early Access products this viewer doesn't qualify for yet, see
 * that function's docs. Every call site rendering the public storefront
 * must pass the real viewer tier, that's the actual visibility boundary,
 * not a cosmetic filter.
 */
export async function getVisibleProducts(viewerTier?: VipTier | null): Promise<Product[]> {
  const [dbOnly, deletedStaticRows] = await Promise.all([
    getDbOnlyProducts(viewerTier),
    db.product.findMany({
      where: { slug: { in: [...staticIds] }, deletedAt: { not: null } },
      select: { slug: true },
    }),
  ]);
  const deletedStaticIds = new Set(deletedStaticRows.map((r) => r.slug));
  const visibleStatic = products.filter((p) => !deletedStaticIds.has(p.id));
  return [...dbOnly, ...visibleStatic];
}

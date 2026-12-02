import "server-only";
import type { Category, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { products as staticProducts } from "@/data/products";

/** Deterministic SKU from a product slug, must match how Zoho items are keyed. */
export function skuForSlug(slug: string): string {
  return `THH-${slug.toUpperCase().replace(/[^A-Z0-9]+/g, "-")}`;
}

/**
 * Mirror the storefront catalog (src/data/products.ts) into the Product table.
 * The storefront renders from the static file, but the cart, orders and Zoho
 * sync all key off DB Product rows, so every catalog product must exist here
 * with a SKU, or it can't be ordered or shipped.
 *
 * Upsert by slug (= the static product id). On update we deliberately leave
 * admin-owned fields untouched, Zoho owns `stock`/`zohoItemId`, and the admin
 * panel owns the merchandising badges (`isNew`/`bestSeller`/`isFeatured`/
 * `isPremium`/`isProfessional`/`featured`), `availability`, `whatsIncluded` and
 * the per-SKU installation documents. Those are only seeded on first create, so
 * a re-sync never wipes an admin's choices or auto-marks a product. `deletedAt`
 * is deliberately never part of `data` either, a re-sync must never resurrect a
 * product an admin soft-deleted (see deleteProduct in actions/admin.ts).
 */
const DEFAULT_WHATS_INCLUDED = [
  "1 × THH Living Light Fixture",
  "Mounting Hardware",
  "Installation Instructions",
  "Warranty Information",
];

export async function syncCatalogToDb(): Promise<{ created: number; updated: number }> {
  let created = 0;
  let updated = 0;

  for (const p of staticProducts) {
    // Synced from the static catalog on every run.
    const data = {
      name: p.name,
      subtitle: p.subtitle ?? null,
      shortDescription: p.shortDescription ?? null,
      description: p.description ?? null,
      keyFeatures: p.keyFeatures ?? [],
      installation: p.installation ?? null,
      warranty: p.warranty ?? null,
      seoTitle: p.seoTitle ?? null,
      seoDescription: p.seoDescription ?? null,
      material: p.material,
      sku: skuForSlug(p.id),
      price: p.price,
      comparePrice: p.comparePrice ?? null,
      image: p.image,
      gallery: p.gallery ?? [],
      category: p.category as Category,
      subcategory: p.subcategory,
      subcategoryLabel: p.subcategoryLabel,
      spaces: p.spaces,
      smart: p.smart ?? false,
      series: p.series ?? null,
      model: p.model ?? null,
      finishes: (p.finishes ?? undefined) as Prisma.InputJsonValue | undefined,
      specs: (p.specs ?? undefined) as Prisma.InputJsonValue | undefined,
      story: (p.story ?? undefined) as Prisma.InputJsonValue | undefined,
    };

    // Seeded only when the row is first created; owned by the admin thereafter.
    const createOnlyDefaults = {
      stock: 50,
      isNew: p.isNew ?? false,
      bestSeller: p.bestSeller ?? false,
      featured: p.featured ?? [],
      isPremium: p.featured?.includes("premium") ?? false,
      isProfessional: p.featured?.includes("professional") ?? false,
      whatsIncluded: DEFAULT_WHATS_INCLUDED,
    };

    const existing = await db.product.findUnique({ where: { slug: p.id }, select: { id: true } });
    if (existing) {
      await db.product.update({ where: { slug: p.id }, data });
      updated++;
    } else {
      await db.product.create({ data: { slug: p.id, ...createOnlyDefaults, ...data } });
      created++;
    }
  }

  return { created, updated };
}

/**
 * Copy the catalog's own size/wattage variants into each product's `sizes`
 * column, so they appear in the admin panel and can be edited.
 *
 * The storefront falls back to the catalog file when `sizes` is empty, so
 * these options rendered correctly on the product page while the admin form,
 * which only reads the database, showed no variant rows at all: a price set
 * per size (12" $119, 16" $139, 18" $149) was visible to customers but not
 * editable by an admin.
 *
 * Only ever fills a product whose `sizes` is currently empty, so an admin who
 * has already defined their own options keeps them untouched, and re-running
 * this never reverts a later edit.
 */
export async function backfillVariantsToDb(): Promise<{ filled: number; skipped: number }> {
  let filled = 0;
  let skipped = 0;

  for (const p of staticProducts) {
    if (!p.variants?.length) continue;

    const row = await db.product.findUnique({
      where: { slug: p.id },
      select: { id: true, sizes: true },
    });
    if (!row) continue;

    const existing = Array.isArray(row.sizes) ? (row.sizes as unknown[]) : [];
    if (existing.length > 0) {
      skipped++; // Admin already owns this product's options.
      continue;
    }

    // Carry across only the fields the admin's variant editor understands, so
    // every seeded option is fully editable rather than partly opaque.
    const sizes = p.variants.map((v) => ({
      name: v.name,
      ...(v.price != null ? { price: v.price } : {}),
      ...(v.image ? { image: v.image } : {}),
      ...(v.description ? { description: v.description } : {}),
      ...(v.specs?.length ? { attrs: v.specs } : {}),
    }));

    await db.product.update({
      where: { id: row.id },
      data: { sizes: sizes as unknown as Prisma.InputJsonValue },
    });
    filled++;
  }

  return { filled, skipped };
}

/** The set of SKUs that belong to the current storefront catalog. */
export function currentCatalogSkus(): string[] {
  return staticProducts.map((p) => skuForSlug(p.id));
}

/**
 * Backfill a deterministic SKU onto every DB product that doesn't have one
 * yet, admin-created products (Admin -> Products -> New Product) can be saved
 * with no SKU, but Zoho sync matches products by SKU, so a product with none
 * is invisible to seedZohoCatalog and never gets created in Zoho.
 */
export async function backfillMissingSkus(): Promise<{ filled: number }> {
  const rows = await db.product.findMany({
    where: { sku: null },
    select: { id: true, slug: true },
  });

  let filled = 0;
  for (const row of rows) {
    const sku = skuForSlug(row.slug);
    const taken = await db.product.findUnique({ where: { sku }, select: { id: true } });
    if (taken) continue; // Slug collision with an existing SKU, skip rather than fail the whole run.
    await db.product.update({ where: { id: row.id }, data: { sku } });
    filled++;
  }

  return { filled };
}

/** Every product's SKU currently in the DB (static catalog + admin-created), the full set Zoho sync should cover. */
export async function allDbProductSkus(): Promise<string[]> {
  const rows = await db.product.findMany({ where: { sku: { not: null } }, select: { sku: true } });
  return rows.map((r) => r.sku!);
}

import "server-only";
import { db } from "@/lib/db";
import type { Category, Product } from "@/data/products";

export const DEFAULT_WARRANTY_LABEL = "5-Year Limited Warranty";
export const DEFAULT_WARRANTY_TEXT =
  "Backed by a comprehensive 5-year limited warranty covering manufacturing defects. Designed for lasting outdoor performance.";

/**
 * The fixed set of product types warranty coverage can be assigned to.
 * "default" is the sitewide fallback shown when a product's type has no
 * override yet (and everywhere a single generic line is needed, e.g. the
 * homepage trust bar).
 */
export const WARRANTY_PRODUCT_TYPES = [
  { slug: "default", name: "Default (sitewide fallback)" },
  { slug: "outdoor-fixtures", name: "Outdoor Fixtures" },
  { slug: "indoor-lighting", name: "Indoor Lighting" },
  { slug: "led-components", name: "Integrated LED Components" },
  { slug: "smart-controllers", name: "Smart Controllers" },
  { slug: "transformers", name: "Transformers" },
  { slug: "ceiling-fans", name: "Ceiling Fans" },
  { slug: "kitchen-bath", name: "Kitchen & Bath Fixtures" },
  { slug: "accessories", name: "Accessories" },
] as const;

export type WarrantyProductType = (typeof WARRANTY_PRODUCT_TYPES)[number]["slug"];

/** Maps a catalog product's `category` to the warranty product type it falls under. */
const CATEGORY_TO_WARRANTY_TYPE: Record<Category, WarrantyProductType> = {
  outdoor: "outdoor-fixtures",
  landscape: "outdoor-fixtures",
  indoor: "indoor-lighting",
  fans: "ceiling-fans",
  smart: "smart-controllers",
  power: "transformers",
  kitchenbath: "kitchen-bath",
};

export type WarrantyTermData = { label: string; text: string };

/** All warranty term rows, admin editor only (raw, may be missing rows for types never saved). */
export async function getAllWarrantyTerms() {
  return db.warrantyTerm.findMany({ orderBy: { order: "asc" } });
}

/** The effective term for a single product type, falling back to the temporary default copy. */
export async function getWarrantyTermFor(productType: string): Promise<WarrantyTermData> {
  const row = await db.warrantyTerm.findUnique({ where: { productType } });
  if (row) return { label: row.label, text: row.text };
  if (productType === "default") {
    return { label: DEFAULT_WARRANTY_LABEL, text: DEFAULT_WARRANTY_TEXT };
  }
  return getWarrantyTermFor("default");
}

/** The sitewide fallback term, used on the homepage and anywhere no specific product is in context. */
export async function getDefaultWarrantyTerm(): Promise<WarrantyTermData> {
  return getWarrantyTermFor("default");
}

/**
 * The effective warranty term for a catalog product: its own SKU-level
 * `warranty` override text if set, otherwise its category's product-type
 * term, otherwise the sitewide default.
 */
export async function getProductWarrantyTerm(
  product: Pick<Product, "category" | "warranty">
): Promise<WarrantyTermData> {
  const productType = CATEGORY_TO_WARRANTY_TYPE[product.category] ?? "default";
  const term = await getWarrantyTermFor(productType);
  if (product.warranty?.trim()) {
    return { label: term.label, text: product.warranty };
  }
  return term;
}

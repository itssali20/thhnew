import "server-only";
import type { AvailabilityStatus, OpenBoxCondition, Prisma } from "@prisma/client";
import type { Spec, Finish, ProductStory, ProductVariant } from "@/data/products";
import { db } from "@/lib/db";

export type ProductDocs = {
  installPdfUrl: string | null;
  userManualUrl: string | null;
  wiringDiagramUrl: string | null;
  smartSetupUrl: string | null;
  videoInstallUrl: string | null;
};

/** AR model for the "View in AR" button; null when no .glb has been uploaded. */
export type ArModel = {
  url: string;
  placement: "floor" | "wall";
};

export type SpecialOffer = {
  isOpenBox: boolean;
  openBoxCondition: OpenBoxCondition | null;
  isLastCall: boolean;
  note: string | null;
  isThursdaySale: boolean;
  thursdaySalePercent: number | null;
};

export type ProductMeta = {
  isNew: boolean;
  bestSeller: boolean;
  isFeatured: boolean;
  isPremium: boolean;
  isProfessional: boolean;
  availability: AvailabilityStatus;
  arModel: ArModel | null;
  /** True only for eligible, physically in-stock products. */
  readyToShip: boolean;
  /** Admin-set ship-by date, null when unset or already past (see shipsByLabel). */
  shipsByDate: Date | null;
  whatsIncluded: string[];
  docs: ProductDocs;
  specialOffer: SpecialOffer;
  /**
   * Live, admin-editable price, overrides the static catalog's hardcoded
   * price/comparePrice everywhere it's displayed (cards, product page), so
   * an admin price edit is actually visible to customers, not just charged
   * silently at checkout (which already reads the DB price directly).
   */
  price: number;
  comparePrice: number | null;
  freeShippingEligible: boolean;
  /** Admin-editable overrides for the static catalog's own keyFeatures/specs,
   * used whenever the admin has entered anything (see productsByCategory
   * page for the merge rule: DB wins only when non-empty). */
  keyFeatures: string[];
  specs: Spec[];
  /** Admin-editable overrides for the static catalog's own finishes/story,
   * same "DB wins only when set" rule as keyFeatures/specs above. */
  finishes: Finish[];
  /** Admin-editable size/wattage variants, same merge rule, same shape as
   * the static catalog's own `variants`. */
  sizes: ProductVariant[];
  /** Heading above the option buttons, e.g. "Select Cable Length". */
  variantLabel: string | null;
  /** Which specification field set this product's options use. */
  variantCategory: string | null;
  story: ProductStory | null;
  /** Explicit "ETL Listed" flag, shows the ETL badge directly (also still
   * honored via a "Certification" Technical Specification line, see
   * hasCertificationSpec, for products set up that way before this existed). */
  isCertified: boolean;
  /** Per-product visibility for the three trust-badge icons on the product page. */
  showWarrantyBadge: boolean;
  showShippingBadge: boolean;
  showCheckoutBadge: boolean;
  /** Admin-set overrides for the storefront <title>/meta description, fall back to the static catalog's own seoTitle/seoDescription (see generateMetadata). */
  seoTitle: string | null;
  seoDescription: string | null;
  /** Alt text for the main image + gallery, falls back to the product name when null. */
  imageAltText: string | null;
  /** Overrides the /products/{slug} canonical URL when set. */
  canonicalUrl: string | null;
  /** The real inventory SKU (matched to Zoho), preferred over the static catalog's `model` field for structured data. */
  sku: string | null;
  /**
   * Live, admin-uploaded photos, override the static catalog's hardcoded
   * image/gallery everywhere they're displayed, so replacing a photo in the
   * admin panel is actually visible to customers and to Google.
   */
  image: string;
  gallery: string[];
};

const AVAILABILITY_META: Record<
  AvailabilityStatus,
  { label: string; tone: "in" | "low" | "out" | "soon"; purchasable: boolean }
> = {
  IN_STOCK: { label: "In Stock", tone: "in", purchasable: true },
  LOW_STOCK: { label: "Low Stock", tone: "low", purchasable: true },
  OUT_OF_STOCK: { label: "Out of Stock", tone: "out", purchasable: false },
  PRE_ORDER: { label: "Pre-Order", tone: "soon", purchasable: true },
  COMING_SOON: { label: "Coming Soon", tone: "soon", purchasable: false },
  BACKORDERED: { label: "Backordered", tone: "low", purchasable: true },
};

export function availabilityLabel(status: AvailabilityStatus) {
  return AVAILABILITY_META[status].label;
}
export function availabilityTone(status: AvailabilityStatus) {
  return AVAILABILITY_META[status].tone;
}
export function isPurchasable(status: AvailabilityStatus) {
  return AVAILABILITY_META[status].purchasable;
}

function toMeta(row: {
  isNew: boolean;
  bestSeller: boolean;
  isFeatured: boolean;
  isPremium: boolean;
  isProfessional: boolean;
  availability: AvailabilityStatus;
  stock: number;
  shipsByDate: Date | null;
  whatsIncluded: string[];
  installPdfUrl: string | null;
  userManualUrl: string | null;
  wiringDiagramUrl: string | null;
  smartSetupUrl: string | null;
  videoInstallUrl: string | null;
  arModelUrl: string | null;
  arPlacement: string | null;
  isOpenBox: boolean;
  openBoxCondition: OpenBoxCondition | null;
  isLastCall: boolean;
  specialOfferNote: string | null;
  isThursdaySale: boolean;
  thursdaySalePercent: number | null;
  price: Prisma.Decimal;
  comparePrice: Prisma.Decimal | null;
  freeShippingEligible: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  imageAltText: string | null;
  canonicalUrl: string | null;
  sku: string | null;
  image: string;
  gallery: string[];
  keyFeatures: string[];
  specs: Prisma.JsonValue;
  finishes: Prisma.JsonValue;
  sizes: Prisma.JsonValue;
  variantLabel: string | null;
  variantCategory: string | null;
  story: Prisma.JsonValue;
  showWarrantyBadge: boolean;
  showShippingBadge: boolean;
  showCheckoutBadge: boolean;
  isCertified: boolean;
}): ProductMeta {
  return {
    isNew: row.isNew,
    bestSeller: row.bestSeller,
    isFeatured: row.isFeatured,
    isPremium: row.isPremium,
    isProfessional: row.isProfessional,
    availability: row.availability,
    arModel: row.arModelUrl
      ? { url: row.arModelUrl, placement: row.arPlacement === "wall" ? "wall" : "floor" }
      : null,
    // Only in-stock items with real inventory imply ready-to-ship.
    readyToShip: row.availability === "IN_STOCK" && row.stock > 0,
    shipsByDate: row.shipsByDate,
    whatsIncluded: row.whatsIncluded,
    docs: {
      installPdfUrl: row.installPdfUrl,
      userManualUrl: row.userManualUrl,
      wiringDiagramUrl: row.wiringDiagramUrl,
      smartSetupUrl: row.smartSetupUrl,
      videoInstallUrl: row.videoInstallUrl,
    },
    specialOffer: {
      isOpenBox: row.isOpenBox,
      openBoxCondition: row.openBoxCondition,
      isLastCall: row.isLastCall,
      note: row.specialOfferNote,
      isThursdaySale: row.isThursdaySale,
      thursdaySalePercent: row.thursdaySalePercent,
    },
    price: Number(row.price),
    comparePrice: row.comparePrice != null ? Number(row.comparePrice) : null,
    freeShippingEligible: row.freeShippingEligible,
    seoTitle: row.seoTitle,
    seoDescription: row.seoDescription,
    imageAltText: row.imageAltText,
    canonicalUrl: row.canonicalUrl,
    sku: row.sku,
    image: row.image,
    gallery: row.gallery,
    keyFeatures: row.keyFeatures,
    specs: Array.isArray(row.specs) ? (row.specs as unknown as Spec[]) : [],
    finishes: Array.isArray(row.finishes) ? (row.finishes as unknown as Finish[]) : [],
    sizes: Array.isArray(row.sizes) ? (row.sizes as unknown as ProductVariant[]) : [],
    variantLabel: row.variantLabel,
    variantCategory: row.variantCategory,
    story: row.story && typeof row.story === "object" ? (row.story as unknown as ProductStory) : null,
    showWarrantyBadge: row.showWarrantyBadge,
    showShippingBadge: row.showShippingBadge,
    showCheckoutBadge: row.showCheckoutBadge,
    isCertified: row.isCertified,
  };
}

const META_SELECT = {
  slug: true,
  isNew: true,
  bestSeller: true,
  isFeatured: true,
  isPremium: true,
  isProfessional: true,
  availability: true,
  stock: true,
  shipsByDate: true,
  whatsIncluded: true,
  installPdfUrl: true,
  userManualUrl: true,
  wiringDiagramUrl: true,
  smartSetupUrl: true,
  videoInstallUrl: true,
  arModelUrl: true,
  arPlacement: true,
  isOpenBox: true,
  openBoxCondition: true,
  isLastCall: true,
  specialOfferNote: true,
  isThursdaySale: true,
  thursdaySalePercent: true,
  price: true,
  comparePrice: true,
  freeShippingEligible: true,
  seoTitle: true,
  seoDescription: true,
  imageAltText: true,
  canonicalUrl: true,
  sku: true,
  image: true,
  gallery: true,
  keyFeatures: true,
  specs: true,
  finishes: true,
  sizes: true,
  variantLabel: true,
  variantCategory: true,
  story: true,
  showWarrantyBadge: true,
  showShippingBadge: true,
  showCheckoutBadge: true,
  isCertified: true,
} as const;

/** Admin-owned merchandising/availability/content meta for every product, keyed by slug. */
export async function getProductMetaMap(): Promise<Record<string, ProductMeta>> {
  const rows = await db.product.findMany({ select: META_SELECT });
  const map: Record<string, ProductMeta> = {};
  for (const row of rows) map[row.slug] = toMeta(row);
  return map;
}

/** Admin-owned meta for a single product by slug (= static catalog id). */
export async function getProductMeta(slug: string): Promise<ProductMeta | null> {
  const row = await db.product.findUnique({ where: { slug }, select: META_SELECT });
  return row ? toMeta(row) : null;
}

/** How many products are genuinely ready to ship, in stock with real inventory. */
export async function getReadyToShipCount(): Promise<number> {
  return db.product.count({ where: { availability: "IN_STOCK", stock: { gt: 0 } } });
}

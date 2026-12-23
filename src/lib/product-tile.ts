import { CATEGORY_LABELS, type Finish, type Product, type ProductVariant } from "@/data/products";
import { TIER_META } from "@/lib/loyalty-constants";

export type Availability = "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK" | "PRE_ORDER" | "COMING_SOON" | "BACKORDERED";

/** Admin-owned display meta for a product card; overrides the static catalog when present. */
export type CardMeta = {
  isNew: boolean;
  bestSeller: boolean;
  isFeatured?: boolean;
  availability: Availability;
  specialOffer?: {
    isOpenBox: boolean;
    isLastCall: boolean;
    isThursdaySale?: boolean;
  };
  price?: number;
  comparePrice?: number | null;
  image?: string;
  imageAltText?: string | null;
  finishes?: Finish[];
  sizes?: ProductVariant[];
};

export type TileBadge = { label: string; tone: "gold" | "ink" | "rose" | "outline" };

/** Everything a product tile needs, already merged from the catalog and admin meta. */
export type TileProduct = {
  id: string;
  name: string;
  category: string;
  categoryLabel: string;
  image: string;
  imageAlt: string;
  price: number;
  comparePrice: number | null;
  isNew: boolean;
  isBestSeller: boolean;
  isFeatured: boolean;
  availability: Availability;
  /** Offer and membership badges, in display order. */
  badges: TileBadge[];
  /** Present when the product can go straight into the bag without choosing options. */
  quickAdd: { finish?: string } | null;
};

function quickAddFor(finishes: Finish[], variants: ProductVariant[], availability: Availability): TileProduct["quickAdd"] {
  if (availability === "OUT_OF_STOCK" || availability === "COMING_SOON" || variants.length) return null;
  if (!finishes.length) return {};
  return finishes.length === 1 ? { finish: finishes[0].name } : null;
}

function badgesFor(p: Product, meta?: CardMeta): TileBadge[] {
  const offer = meta?.specialOffer;
  const badges: TileBadge[] = [];
  if (offer?.isThursdaySale) badges.push({ label: "Thursday sale", tone: "gold" });
  if (offer?.isLastCall) badges.push({ label: "Last call", tone: "rose" });
  if (offer?.isOpenBox) badges.push({ label: "Open box", tone: "outline" });
  if (p.minTier && p.minTier !== "MEMBER") badges.push({ label: TIER_META[p.minTier].label, tone: "outline" });
  return badges;
}

/** Merges a catalog product with its admin meta into the shape every product tile renders. */
export function toTileProduct(p: Product, meta?: CardMeta): TileProduct {
  const price = meta?.price ?? p.price;
  const comparePrice = meta?.comparePrice !== undefined ? meta.comparePrice : (p.comparePrice ?? null);
  const availability = meta?.availability ?? "IN_STOCK";
  const finishes = meta?.finishes?.length ? meta.finishes : (p.finishes ?? []);
  const variants = meta?.sizes?.length ? meta.sizes : (p.variants ?? []);

  return {
    id: p.id,
    name: p.name,
    category: p.category,
    categoryLabel: CATEGORY_LABELS[p.category],
    image: meta?.image || p.image,
    imageAlt: meta?.imageAltText || p.name,
    price,
    comparePrice: comparePrice && comparePrice > price ? comparePrice : null,
    isNew: meta?.isNew ?? p.isNew ?? false,
    isBestSeller: meta?.bestSeller ?? p.bestSeller ?? false,
    isFeatured: meta?.isFeatured ?? false,
    availability,
    badges: badgesFor(p, meta),
    quickAdd: quickAddFor(finishes, variants, availability),
  };
}

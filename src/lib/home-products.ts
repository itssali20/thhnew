import "server-only";
import { CATEGORY_LABELS, type Product } from "@/data/products";
import { getProductMetaMap } from "@/lib/product-meta";
import { getVisibleProducts } from "@/lib/db-product";
import { getViewerTier } from "@/lib/loyalty";

export type HomeProduct = {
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
  /** Present when the product can go straight into the bag without choosing options. */
  quickAdd: { finish?: string } | null;
};

function quickAddFor(p: Product, purchasable: boolean): HomeProduct["quickAdd"] {
  if (!purchasable || p.variants?.length) return null;
  if (!p.finishes?.length) return {};
  return p.finishes.length === 1 ? { finish: p.finishes[0].name } : null;
}

/**
 * Products merchandised on the homepage: featured, best sellers, new arrivals
 * and anything on sale. Admin-owned meta (photo, price, badges, availability)
 * always wins over the static catalog, matching the /collections cards.
 */
export async function getHomeProducts(limit = 24): Promise<HomeProduct[]> {
  const viewerTier = await getViewerTier();
  const [metaMap, visibleProducts] = await Promise.all([getProductMetaMap(), getVisibleProducts(viewerTier)]);

  const rank = (p: HomeProduct) => Number(p.isFeatured) * 4 + Number(p.isBestSeller) * 2 + Number(p.isNew);

  return visibleProducts
    .map((p): HomeProduct => {
      const meta = metaMap[p.id];
      const price = meta?.price ?? p.price;
      const comparePrice = meta ? meta.comparePrice : p.comparePrice ?? null;
      const availability = meta?.availability ?? "IN_STOCK";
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
        quickAdd: quickAddFor(p, availability !== "OUT_OF_STOCK" && availability !== "COMING_SOON"),
      };
    })
    .filter((p) => p.isFeatured || p.isBestSeller || p.isNew || p.comparePrice !== null)
    .sort((a, b) => rank(b) - rank(a))
    .slice(0, limit);
}

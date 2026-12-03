import "server-only";
import { CATEGORY_LABELS } from "@/data/products";
import { getProductMetaMap } from "@/lib/product-meta";
import { getVisibleProducts } from "@/lib/db-product";
import { getViewerTier } from "@/lib/loyalty";

export type HomeProduct = {
  id: string;
  name: string;
  categoryLabel: string;
  material: string;
  image: string;
  imageAlt: string;
  price: number;
  comparePrice: number | null;
  isNew: boolean;
  isBestSeller: boolean;
  isFeatured: boolean;
};

/**
 * Products merchandised on the homepage: anything the admin ticked "Show on
 * Homepage" for, then Best Sellers. Admin-owned meta (photo, price, badges)
 * always wins over the static catalog, matching the /collections cards.
 */
export async function getHomeProducts(limit = 8): Promise<HomeProduct[]> {
  const viewerTier = await getViewerTier();
  const [metaMap, visibleProducts] = await Promise.all([
    getProductMetaMap(),
    getVisibleProducts(viewerTier),
  ]);

  return visibleProducts
    .map((p): HomeProduct => {
      const meta = metaMap[p.id];
      const price = meta?.price ?? p.price;
      const comparePrice = meta ? meta.comparePrice : p.comparePrice ?? null;
      return {
        id: p.id,
        name: p.name,
        categoryLabel: CATEGORY_LABELS[p.category],
        material: p.material,
        image: meta?.image || p.image,
        imageAlt: meta?.imageAltText || p.name,
        price,
        comparePrice: comparePrice && comparePrice > price ? comparePrice : null,
        isNew: meta?.isNew ?? p.isNew ?? false,
        isBestSeller: meta?.bestSeller ?? p.bestSeller ?? false,
        isFeatured: meta?.isFeatured ?? false,
      };
    })
    .filter((p) => p.isFeatured || p.isBestSeller)
    .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured))
    .slice(0, limit);
}

import "server-only";
import { getProductMetaMap } from "@/lib/product-meta";
import { getVisibleProducts } from "@/lib/db-product";
import { getViewerTier } from "@/lib/loyalty";
import { toTileProduct, type TileProduct } from "@/lib/product-tile";

export type HomeProduct = TileProduct;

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
    .map((p) => toTileProduct(p, metaMap[p.id]))
    .filter((p) => p.isFeatured || p.isBestSeller || p.isNew || p.comparePrice !== null)
    .sort((a, b) => rank(b) - rank(a))
    .slice(0, limit);
}

import Reveal from "@/components/ui/Reveal";
import { PRODUCT_3D } from "@/lib/product-3d";
import { getVisibleProducts } from "@/lib/db-product";
import { getProductMetaMap } from "@/lib/product-meta";
import { getViewerTier } from "@/lib/loyalty";
import Showcase3DClient, { type Showcase3DItem } from "./Showcase3DClient";

/** The fixtures that have an interactive WebGL view, using live admin prices. */
export default async function Showcase3D() {
  const viewerTier = await getViewerTier();
  const [visible, metaMap] = await Promise.all([getVisibleProducts(viewerTier), getProductMetaMap()]);

  const items: Showcase3DItem[] = visible
    .filter((p) => PRODUCT_3D[p.id])
    .map((p) => ({
      slug: p.id,
      name: p.name,
      series: p.series,
      price: metaMap[p.id]?.price ?? p.price,
      image: PRODUCT_3D[p.id].image,
      glow: PRODUCT_3D[p.id].glow,
    }));

  if (items.length === 0) return null;

  return (
    <section aria-label="Explore in 3D" className="bg-night-soft px-5 py-20 sm:px-8 lg:px-14 lg:py-32">
      <div className="mx-auto max-w-360">
        <Reveal>
          <Showcase3DClient items={items} />
        </Reveal>
      </div>
    </section>
  );
}

import Reveal from "@/components/ui/Reveal";
import { products } from "@/data/products";
import { PRODUCT_3D } from "@/lib/product-3d";
import Showcase3DClient, { type Showcase3DItem } from "./Showcase3DClient";

/** The fixtures that have an interactive WebGL view, in catalog order. */
export default function Showcase3D() {
  const items: Showcase3DItem[] = products
    .filter((p) => PRODUCT_3D[p.id])
    .map((p) => ({
      slug: p.id,
      name: p.name,
      series: p.series,
      price: p.price,
      image: PRODUCT_3D[p.id].image,
      glow: PRODUCT_3D[p.id].glow,
    }));

  if (items.length === 0) return null;

  return (
    <section className="bg-night-soft px-6 py-24 lg:px-12 lg:py-32">
      <div className="mx-auto max-w-[1500px]">
        <Reveal>
          <Showcase3DClient items={items} />
        </Reveal>
      </div>
    </section>
  );
}

import Link from "next/link";
import type { TileProduct } from "@/lib/product-tile";
import ProductTile from "@/components/product/ProductTile";
import ArrowIcon from "@/components/ui/ArrowIcon";

export default function RelatedProductsSection({
  products,
  title,
  viewAllHref,
}: {
  products: TileProduct[];
  title: string;
  viewAllHref?: string;
}) {
  if (products.length === 0) return null;
  const id = `related-${title.toLowerCase().replace(/[^a-z]+/g, "-")}`;

  return (
    <section aria-labelledby={id} className="bg-ivory px-3 pb-20 sm:px-4 lg:pb-28">
      <div className="mx-auto max-w-400">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-6 px-2 lg:mb-10 lg:px-6">
          <h2 id={id} className="font-serif text-[clamp(2rem,3.6vw,3.25rem)] font-light leading-[1.04] text-ink">
            {title}
          </h2>
          {viewAllHref && (
            <Link
              href={viewAllHref}
              className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-ink-muted transition-colors hover:text-ink"
            >
              View all <ArrowIcon size={12} />
            </Link>
          )}
        </div>
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {products.map((p) => (
            <li key={p.id}>
              <ProductTile product={p} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

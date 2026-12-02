import Image from "next/image";
import Link from "next/link";
import { Product } from "@/data/products";
import { formatPrice } from "@/lib/utils";

function RelatedProductCard({ product }: { product: Product }) {
  return (
    <Link href={`/products/${product.id}`} className="group text-center block">
      <div className="relative aspect-square overflow-hidden mb-5 bg-night-card">
        <Image
          src={product.image}
          alt={product.name}
          fill
          className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        />
      </div>
      <h3 className="font-serif text-xl font-light text-warm-white mb-1.5 leading-snug group-hover:text-gold-soft transition-colors duration-300">
        {product.name}
      </h3>
      <p className="text-[11px] tracking-[0.24em] uppercase font-light text-warm-dim mb-2.5">
        {product.series ?? product.material}
      </p>
      <p className="text-[14px] font-light text-gold-soft">{formatPrice(product.price)}</p>
    </Link>
  );
}

export default function RelatedProductsSection({
  products,
  title = "Related Products",
  showViewAll = true,
}: {
  products: Product[];
  title?: string;
  showViewAll?: boolean;
}) {
  if (products.length === 0) return null;

  return (
    <section className="bg-night-soft border-t border-hairline py-20 lg:py-28 px-6 lg:px-14">
      <div className="max-w-[1440px] mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-12">
          <h2 className="font-serif text-4xl lg:text-5xl font-light text-warm-white">
            {title}
          </h2>
          {showViewAll && (
            <Link
              href="/collections"
              className="hidden sm:block text-[11px] tracking-[0.24em] uppercase font-light text-gold-soft border-b border-gold-soft/40 pb-0.5 hover:border-gold-soft transition-colors"
            >
              View Full Collection
            </Link>
          )}
        </div>

        {/* 3-column grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-10">
          {products.map((product) => (
            <RelatedProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}

import Image from "next/image";
import Link from "next/link";
import Reveal from "@/components/ui/Reveal";
import { formatPrice } from "@/lib/utils";
import { CATEGORY_LABELS } from "@/data/products";
import { getProductMetaMap } from "@/lib/product-meta";
import { getVisibleProducts } from "@/lib/db-product";
import { getViewerTier } from "@/lib/loyalty";

export default async function BestSellers() {
  const viewerTier = await getViewerTier();
  const [metaMap, visibleProducts] = await Promise.all([
    getProductMetaMap(),
    getVisibleProducts(viewerTier),
  ]);

  // Admin-owned data wins over the static catalog, same merge rule as
  // ProductCard on /collections, so replacing a photo, retitling or
  // repricing a product in the admin panel shows up here too. Reading the
  // static `bestSellers` selector directly (as this used to) meant the
  // homepage could never see any admin edit.
  //
  // Two ways onto this grid: the "Show on Homepage" checkbox puts a specific
  // product here regardless of its badges, and the Best Seller badge still
  // does so on its own. Admin-created products lead, newest first, so a
  // product added today isn't buried behind the static catalog. Deleted
  // products (soft-deleted for static-catalog ones, hard-deleted for
  // admin-created ones) never make it into visibleProducts to begin with.
  // "Show on Homepage" is an explicit editorial choice, so it outranks the
  // automatic Best Seller badge. Without this ordering a featured product
  // would never appear once there are already 8 best sellers, the grid would
  // fill before reaching it and the checkbox would look broken.
  const pieces = visibleProducts
    .filter((p) => {
      const meta = metaMap[p.id];
      return (meta?.isFeatured ?? false) || (meta?.bestSeller ?? p.bestSeller);
    })
    .sort((a, b) => {
      const aFeatured = metaMap[a.id]?.isFeatured ? 1 : 0;
      const bFeatured = metaMap[b.id]?.isFeatured ? 1 : 0;
      return bFeatured - aFeatured;
    })
    .slice(0, 8);

  return (
    <section className="bg-night-soft border-y border-hairline py-14 lg:py-20 px-6 lg:px-12">
      <div className="max-w-[1500px] mx-auto">
        <Reveal>
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-9 lg:mb-12">
            <div>
              <p className="text-[12px] tracking-[0.4em] uppercase font-semibold text-gold-soft mb-5">
                Most Loved
              </p>
              <h2 className="font-serif text-4xl lg:text-[52px] font-light text-warm-white leading-[1.05] tracking-tight">
                Best Sellers
              </h2>
            </div>
            <Link
              href="/collections?collection=best-sellers"
              className="link-underline text-[12px] tracking-[0.28em] uppercase font-normal text-warm-muted hover:text-warm-white transition-colors w-fit"
            >
              Shop All Best Sellers
            </Link>
          </div>
        </Reveal>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-7 sm:gap-x-5 lg:gap-x-7 lg:gap-y-16">
          {pieces.map((p, i) => {
            const meta = metaMap[p.id];
            const image = meta?.image || p.image;
            const imageAlt = meta?.imageAltText || p.name;
            const price = meta?.price ?? p.price;
            const isNew = meta?.isNew ?? p.isNew;
            // Only claim "Best Seller" when it actually is one. A product
            // placed here purely by the Show on Homepage checkbox must not
            // be labelled with a badge it wasn't given.
            const isBestSeller = meta?.bestSeller ?? p.bestSeller;

            return (
            <Reveal key={p.id} delay={(i % 4) * 90}>
              <Link href={`/products/${p.id}`} className="group block">
                <div className="relative aspect-[3/4] overflow-hidden bg-night mb-5">
                  <Image
                    src={image}
                    alt={imageAlt}
                    fill
                    className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105"
                    sizes="(max-width: 1024px) 50vw, 25vw"
                  />
                  {isBestSeller && (
                    <span className="absolute top-4 left-4 bg-gold-soft/90 px-3 py-1.5 text-[11px] tracking-[0.24em] uppercase font-semibold text-night">
                      Best Seller
                    </span>
                  )}
                  {isNew && (
                    <span className="absolute top-4 right-4 bg-night/80 backdrop-blur-sm border border-gold-soft/30 px-3 py-1.5 text-[11px] tracking-[0.24em] uppercase font-medium text-gold-soft">
                      New
                    </span>
                  )}
                  <div className="absolute bottom-0 left-0 right-0 bg-night/80 backdrop-blur-sm py-3.5 text-center translate-y-full group-hover:translate-y-0 transition-transform duration-500">
                    <span className="text-[11px] tracking-[0.3em] uppercase font-medium text-warm-white">
                      View Details
                    </span>
                  </div>
                </div>
                <p className="text-[11px] tracking-[0.24em] uppercase font-medium text-gold-soft/90 mb-2">
                  {CATEGORY_LABELS[p.category]}
                </p>
                <h3 className="font-serif text-[21px] font-light text-warm-white leading-snug mb-2 group-hover:text-gold-soft transition-colors duration-300">
                  {p.name}
                </h3>
                <p className="text-[11px] tracking-[0.2em] uppercase font-normal text-warm-dim mb-2.5">
                  {p.material}
                </p>
                <p className="text-[15px] font-normal text-gold-soft">{formatPrice(price)}</p>
              </Link>
            </Reveal>
            );
          })}
        </div>

        <Reveal delay={150}>
          <div className="text-center mt-16">
            <Link
              href="/collections"
              className="inline-flex items-center gap-3 border border-warm-white/25 text-warm-white text-[12px] tracking-[0.28em] uppercase font-normal px-10 py-5 hover:border-gold-soft hover:text-gold-soft transition-colors duration-300"
            >
              Explore the Full Catalog →
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

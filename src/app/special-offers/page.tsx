import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ProductCard from "@/components/product/ProductCard";
import Reveal from "@/components/ui/Reveal";
import { getProductMetaMap } from "@/lib/product-meta";
import { getVisibleProducts } from "@/lib/db-product";
import { getViewerTier } from "@/lib/loyalty";
import { OPEN_BOX_CONDITION_LABEL, LAST_CALL_MESSAGE } from "@/lib/special-offers";

export const metadata: Metadata = {
  title: "Special Offers, THH Living",
  description:
    "Thursday Sale limited-time discounts, Open Box showroom, photography, demo and return units at a reduced price, and Last Call discontinued fixtures, final inventory, while it lasts.",
};

export default async function SpecialOffersPage() {
  const viewerTier = await getViewerTier();
  const [metaMap, visibleProducts] = await Promise.all([getProductMetaMap(), getVisibleProducts(viewerTier)]);

  const openBox = visibleProducts.filter((p) => metaMap[p.id]?.specialOffer.isOpenBox);
  const lastCall = visibleProducts.filter((p) => metaMap[p.id]?.specialOffer.isLastCall);
  const thursdaySale = visibleProducts.filter((p) => metaMap[p.id]?.specialOffer.isThursdaySale);

  const hasAny = openBox.length > 0 || lastCall.length > 0 || thursdaySale.length > 0;

  return (
    <>
      <Header />

      <main className="pt-27.5 lg:pt-30 bg-night min-h-screen">
        {/* Hero */}
        <section className="px-6 lg:px-14 pt-16 lg:pt-24 pb-10 text-center">
          <div className="max-w-3xl mx-auto">
            <p className="text-[12px] tracking-[0.32em] uppercase font-semibold text-gold-soft mb-6">
              Limited Availability
            </p>
            <h1 className="font-serif text-4xl lg:text-[56px] font-light leading-tight tracking-tight text-warm-white mb-6">
              Special Offers
            </h1>
            <p className="text-[15px] lg:text-[17px] font-light text-warm-muted leading-[1.8]">
              Showroom pieces, photography samples, inspected returns, and the last of a
              discontinued run, each priced accordingly and clearly disclosed. Same
              craftsmanship, limited stock, no restock.
            </p>
          </div>
        </section>

        {!hasAny ? (
          <section className="px-6 lg:px-14 py-24 text-center">
            <p className="font-serif italic text-xl text-warm-muted mb-6">
              No special offers are live right now, check back soon.
            </p>
            <Link
              href="/collections"
              className="text-[11px] tracking-[0.24em] uppercase font-light text-warm-white underline underline-offset-2 hover:text-gold-soft transition-colors"
            >
              Browse All Collections
            </Link>
          </section>
        ) : (
          <>
            {thursdaySale.length > 0 && (
              <section className="px-6 lg:px-14 py-12 lg:py-16">
                <div className="max-w-[1440px] mx-auto">
                  <Reveal>
                    <div className="mb-10 lg:mb-12">
                      <span className="inline-block bg-gold-soft text-night text-[11px] tracking-[0.2em] uppercase font-semibold px-3 py-1.5 mb-4">
                        Thursday Sale
                      </span>
                      <h2 className="font-serif text-3xl lg:text-[40px] font-light text-warm-white leading-tight mb-2">
                        This Week&apos;s Discounts
                      </h2>
                      <p className="text-[14px] lg:text-[15px] font-light text-warm-muted max-w-xl">
                        A limited-time percentage off select fixtures, prices update automatically.
                      </p>
                    </div>
                  </Reveal>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-8 lg:gap-x-8 lg:gap-y-12">
                    {thursdaySale.map((product, i) => {
                      const percent = metaMap[product.id]?.specialOffer.thursdaySalePercent;
                      return (
                        <Reveal key={product.id} delay={(i % 3) * 110}>
                          <div>
                            <ProductCard product={product} meta={metaMap[product.id]} />
                            {percent && (
                              <p className="mt-2 text-[11px] tracking-[0.14em] uppercase font-medium text-gold-soft">
                                {percent}% Off
                              </p>
                            )}
                          </div>
                        </Reveal>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}

            {openBox.length > 0 && (
              <section className="px-6 lg:px-14 py-12 lg:py-16">
                <div className="max-w-[1440px] mx-auto">
                  <Reveal>
                    <div className="mb-10 lg:mb-12">
                      <span className="inline-block bg-gold-ink text-ivory text-[11px] tracking-[0.2em] uppercase font-semibold px-3 py-1.5 mb-4">
                        Open Box
                      </span>
                      <h2 className="font-serif text-3xl lg:text-[40px] font-light text-warm-white leading-tight mb-2">
                        Showroom &amp; Return Units
                      </h2>
                      <p className="text-[14px] lg:text-[15px] font-light text-warm-muted max-w-xl">
                        Opened for showroom display, photography, or returned by a customer, inspected,
                        fully functional, and disclosed at the condition shown on each listing.
                      </p>
                    </div>
                  </Reveal>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-8 lg:gap-x-8 lg:gap-y-12">
                    {openBox.map((product, i) => {
                      const offer = metaMap[product.id]?.specialOffer;
                      return (
                        <Reveal key={product.id} delay={(i % 3) * 110}>
                          <div>
                            <ProductCard product={product} meta={metaMap[product.id]} />
                            {offer?.openBoxCondition && (
                              <p className="mt-2 text-[11px] tracking-[0.14em] uppercase font-medium text-gold-soft">
                                Condition: {OPEN_BOX_CONDITION_LABEL[offer.openBoxCondition]}
                              </p>
                            )}
                          </div>
                        </Reveal>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}

            {lastCall.length > 0 && (
              <section className="px-6 lg:px-14 py-12 lg:py-16 bg-night-soft border-y border-hairline">
                <div className="max-w-[1440px] mx-auto">
                  <Reveal>
                    <div className="mb-10 lg:mb-12">
                      <span className="inline-block bg-rose-900 text-rose-50 text-[11px] tracking-[0.2em] uppercase font-semibold px-3 py-1.5 mb-4">
                        Last Call
                      </span>
                      <h2 className="font-serif text-3xl lg:text-[40px] font-light text-warm-white leading-tight mb-2">
                        Discontinued &amp; Final Inventory
                      </h2>
                      <p className="text-[14px] lg:text-[15px] font-light text-warm-muted max-w-xl">
                        {LAST_CALL_MESSAGE} Once these sell out, they will not be produced again.
                      </p>
                    </div>
                  </Reveal>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-8 lg:gap-x-8 lg:gap-y-12">
                    {lastCall.map((product, i) => (
                      <Reveal key={product.id} delay={(i % 3) * 110}>
                        <ProductCard product={product} meta={metaMap[product.id]} />
                      </Reveal>
                    ))}
                  </div>
                </div>
              </section>
            )}
          </>
        )}
      </main>

      <Footer />
    </>
  );
}

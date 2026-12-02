import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import RgbProductCard from "@/components/product/RgbProductCard";
import Reveal from "@/components/ui/Reveal";
import { hasRgbVariant } from "@/data/products";
import { getVisibleProducts } from "@/lib/db-product";
import { getViewerTier } from "@/lib/loyalty";

export const metadata: Metadata = {
  title: "RGB Collection, THH Living",
  description:
    "The THH Living RGB collection, color-changing RGBCW lighting shown in motion. App- and voice-controlled fixtures that shift from warm white to full 16-million-color scenes.",
};

export default async function RgbCollectionPage() {
  // Computed at request time from the visible catalog rather than the static
  // `rgbProducts` export, that constant is built once at module load from the
  // static file alone, no DB awareness, so a deleted product would never drop
  // out of it and an admin-created RGB product would never appear in it.
  const viewerTier = await getViewerTier();
  const rgbProducts = (await getVisibleProducts(viewerTier)).filter(hasRgbVariant);

  return (
    <>
      <Header />

      <main className="pt-27.5 lg:pt-30 bg-night min-h-screen">
        {/* Hero */}
        <section className="px-6 lg:px-14 pt-16 lg:pt-24 pb-10 text-center">
          <div className="max-w-3xl mx-auto">
            <p className="text-[12px] tracking-[0.32em] uppercase font-semibold text-gold-soft mb-6">
              Color in Motion
            </p>
            <h1 className="font-serif text-4xl lg:text-[56px] font-light leading-tight tracking-tight text-warm-white mb-6">
              The RGB Collection
            </h1>
            <p className="text-[15px] lg:text-[17px] font-light text-warm-muted leading-[1.8]">
              Every fixture here carries a full RGBCW color engine, tunable white for
              every night, sixteen million colors for the moments that call for more.
              Shown in motion, controlled from your phone or your voice.
            </p>
          </div>
        </section>

        {/* Grid */}
        <section className="bg-night py-12 lg:py-16 px-6 lg:px-14">
          <div className="max-w-[1440px] mx-auto">
            {rgbProducts.length > 0 ? (
              <>
                <p className="text-center text-[16px] tracking-[0.24em] uppercase font-light text-warm-muted mb-12">
                  {rgbProducts.length} {rgbProducts.length === 1 ? "Result" : "Results"}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-8 lg:gap-x-8 lg:gap-y-12">
                  {rgbProducts.map((product, i) => (
                    <Reveal key={product.id} delay={(i % 3) * 110}>
                      <RgbProductCard product={product} />
                    </Reveal>
                  ))}
                </div>
              </>
            ) : (
              <div className="py-24 text-center">
                <p className="font-serif italic text-xl text-warm-muted mb-6">
                  No RGB pieces are available just yet.
                </p>
                <Link
                  href="/collections"
                  className="text-[11px] tracking-[0.24em] uppercase font-light text-warm-white underline underline-offset-2 hover:text-gold-soft transition-colors"
                >
                  Browse All Collections
                </Link>
              </div>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}

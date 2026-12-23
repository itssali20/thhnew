import type { Metadata } from "next";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import PageHero, { PageHeroCard } from "@/components/layout/PageHero";
import ClosingCta from "@/components/home/ClosingCta";
import RgbProductCard from "@/components/product/RgbProductCard";
import Eyebrow from "@/components/ui/Eyebrow";
import PillLink from "@/components/ui/PillLink";
import StaggerReveal from "@/components/ui/StaggerReveal";
import { hasRgbVariant, rgbImage, rgbVideo } from "@/data/products";
import { getVisibleProducts } from "@/lib/db-product";
import { getViewerTier } from "@/lib/loyalty";
import { getProductMetaMap } from "@/lib/product-meta";
import { toTileProduct } from "@/lib/product-tile";

export const metadata: Metadata = {
  title: "RGB Collection, THH Living",
  description:
    "The THH Living RGB collection, color-changing RGBCW lighting shown in motion. App- and voice-controlled fixtures that shift from warm white to full 16-million-color scenes.",
};

const FEATURES = [
  { title: "Tunable white", body: "Warm to cool white for every evening, every room and every task." },
  { title: "16 million colors", body: "A full RGB engine for the moments that call for more than white." },
  { title: "App and voice", body: "Set scenes from your phone, or simply ask your voice assistant." },
];

export default async function RgbCollectionPage() {
  // Built at request time from the visible catalog so admin-created RGB
  // products appear and deleted ones drop out.
  const [viewerTier, metaMap] = await Promise.all([getViewerTier(), getProductMetaMap()]);
  const items = (await getVisibleProducts(viewerTier)).filter(hasRgbVariant).map((p) => ({
    tile: toTileProduct(p, metaMap[p.id]),
    video: rgbVideo(p),
    image: rgbImage(p),
  }));
  const heroVideo = items.find((i) => i.video);

  return (
    <>
      <Header />
      <main className="bg-night text-warm-white">
        <PageHero
          eyebrow="Color in motion"
          title={
            <>
              The RGB <em>collection.</em>
            </>
          }
          intro="Every fixture here carries a full RGBCW color engine: tunable white for every night, sixteen million colors for the moments that call for more."
          video={heroVideo?.video}
          image={heroVideo?.image ?? "/scenes/modern-home-dusk.jpg"}
          crumbs={[{ label: "Home", href: "/" }, { label: "Collections", href: "/collections" }, { label: "RGB" }]}
          aside={
            <>
              <PageHeroCard href="/collections" eyebrow="Full catalog" title="Browse every fixture in the collection" className="flex-1" />
              <PageHeroCard href="/contact" eyebrow="Ask a specialist" title="Not sure which fixtures suit your space?" tone="gold" className="flex-1" />
            </>
          }
        />

        <section aria-labelledby="rgb-grid-title" className="px-3 pb-3 pt-16 sm:px-4 lg:pt-24">
          <div className="mx-auto max-w-400">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-6 px-2 lg:mb-12 lg:px-6">
              <div>
                <Eyebrow>Shown in motion</Eyebrow>
                <h2 id="rgb-grid-title" className="mt-6 font-serif text-[clamp(2rem,3.6vw,3.5rem)] font-light leading-[1.05]">
                  Light that <em className="text-gold-bright">changes with you.</em>
                </h2>
              </div>
              {items.length > 0 && (
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-warm-white/60">
                  {items.length} {items.length === 1 ? "piece" : "pieces"}
                </p>
              )}
            </div>

            {items.length > 0 ? (
              <StaggerReveal className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((item, i) => (
                  <div key={item.tile.id} data-stagger className="h-full">
                    <RgbProductCard product={item.tile} video={item.video} image={item.image} priority={i < 3} />
                  </div>
                ))}
              </StaggerReveal>
            ) : (
              <div className="flex flex-col items-start gap-8 rounded-[28px] bg-night-card p-8 sm:flex-row sm:items-end sm:justify-between lg:p-14">
                <p className="max-w-lg font-serif text-[clamp(1.6rem,2.6vw,2.4rem)] font-light leading-[1.15]">
                  No RGB pieces are available just yet. The full collection is a good place to start.
                </p>
                <PillLink href="/collections">Browse the collection</PillLink>
              </div>
            )}

            <ul className="mt-3 grid gap-3 sm:grid-cols-3">
              {FEATURES.map((f) => (
                <li key={f.title} className="rounded-3xl border border-warm-white/10 p-7 lg:p-9">
                  <p className="font-serif text-[24px] font-light leading-tight">{f.title}</p>
                  <p className="mt-2 text-[14px] font-light leading-relaxed text-warm-muted">{f.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <ClosingCta />
      </main>
      <Footer />
    </>
  );
}

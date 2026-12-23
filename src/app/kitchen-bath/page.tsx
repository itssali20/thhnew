import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import PageHero, { PageHeroCard } from "@/components/layout/PageHero";
import ProductTile from "@/components/product/ProductTile";
import ClosingCta from "@/components/home/ClosingCta";
import ArrowIcon from "@/components/ui/ArrowIcon";
import Eyebrow from "@/components/ui/Eyebrow";
import PillLink from "@/components/ui/PillLink";
import StaggerReveal from "@/components/ui/StaggerReveal";
import { resolveCategoryImage } from "@/lib/category-images";
import { getProductTaxonomyMap } from "@/lib/taxonomy";
import { getProductMetaMap } from "@/lib/product-meta";
import { getVisibleProducts } from "@/lib/db-product";
import { getViewerTier } from "@/lib/loyalty";
import { toTileProduct } from "@/lib/product-tile";
import {
  ensureKitchenBathTaxonomy,
  getKitchenBathCategories,
  KITCHEN_BATH_LABEL,
  KITCHEN_BATH_SLUG,
} from "@/lib/kitchen-bath";

export const metadata: Metadata = {
  title: "Kitchen & Bath, THH Living",
  description:
    "The THH Living Kitchen & Bath department. Kitchen sinks and faucets, bathroom faucets, shower systems, handheld showers and bath accessories, in matte black, brushed gold, chrome and brushed nickel.",
};

const FINISHES = [
  { name: "Matte black", swatch: "bg-[radial-gradient(circle_at_30%_30%,#4a4642,#141210_70%)]" },
  { name: "Brushed gold", swatch: "bg-[radial-gradient(circle_at_30%_30%,#f1d9a6,#b8935a_55%,#7a5a2c)]" },
  { name: "Chrome", swatch: "bg-[radial-gradient(circle_at_30%_30%,#ffffff,#c9ccd1_45%,#6f747b)]" },
  { name: "Brushed nickel", swatch: "bg-[radial-gradient(circle_at_30%_30%,#e9e5dc,#a8a397_55%,#6c685f)]" },
];

const ASSURANCES = [
  {
    title: "Solid brass construction",
    body: "Cast bodies and precision cartridges, not plated zinc, rated for a lifetime of daily use.",
  },
  {
    title: "Finishes that hold",
    body: "PVD and powder-coated finishes tested against tarnish, corrosion and daily cleaning.",
  },
  {
    title: "Coordinated suites",
    body: "Every finish is matched across faucets, showers and accessories so a room reads as one.",
  },
];

const SHOP_ALL = `/collections?category=${KITCHEN_BATH_SLUG}`;

export default async function KitchenBathPage() {
  // Seeds the department the first time this page is served, so it is live
  // without a manual admin step. Idempotent and never overwrites admin edits.
  await ensureKitchenBathTaxonomy();
  const viewerTier = await getViewerTier();
  const [categories, taxonomyMap, metaMap, products] = await Promise.all([
    getKitchenBathCategories(),
    getProductTaxonomyMap(),
    getProductMetaMap(),
    getVisibleProducts(viewerTier),
  ]);

  const featured = products
    .filter((p) => taxonomyMap[p.id]?.categorySlugs.includes(KITCHEN_BATH_SLUG))
    .map((p) => toTileProduct(p, metaMap[p.id]))
    .slice(0, 8);

  return (
    <>
      <Header />

      <main className="bg-night text-warm-white">
        <PageHero
          eyebrow={KITCHEN_BATH_LABEL}
          title={
            <>
              Where the house
              <br />
              <em>is used the most.</em>
            </>
          }
          intro="Solid brass sinks, faucets, shower systems and hardware, held to the same standard as everything else we build, in matte black, brushed gold, chrome and brushed nickel."
          image={resolveCategoryImage(KITCHEN_BATH_SLUG, null)}
          imageAlt="A luxury kitchen interior by THH Living"
          crumbs={[{ label: "Home", href: "/" }, { label: KITCHEN_BATH_LABEL }]}
          actions={
            <>
              <PillLink href={SHOP_ALL}>Shop the department</PillLink>
              <PillLink href="/contact" variant="outline-light">
                Book a consultation
              </PillLink>
            </>
          }
          aside={
            <>
              <PageHeroCard href="#finishes" eyebrow="Four finishes" title="Matched across the whole room" tone="gold" className="flex-1" />
              <PageHeroCard href="/design" eyebrow="Free service" title="Plan a kitchen or bath with a specialist" className="flex-1" />
            </>
          }
        />

        <section aria-labelledby="kb-departments" className="bg-ivory text-ink">
          <div className="mx-auto max-w-400 px-3 py-20 sm:px-4 lg:py-28">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-6 px-2 lg:mb-14 lg:px-6">
              <div>
                <Eyebrow tone="light">Shop the department</Eyebrow>
                <h2
                  id="kb-departments"
                  className="mt-6 font-serif text-[clamp(2.4rem,5vw,4.5rem)] font-light leading-[1.02] tracking-[-0.02em]"
                >
                  Every fixture, <em className="text-gold-ink">considered.</em>
                </h2>
              </div>
              <PillLink href={SHOP_ALL} variant="outline-dark">
                View everything
              </PillLink>
            </div>

            {categories.length > 0 ? (
              <StaggerReveal className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((cat, i) => (
                  <div
                    key={cat.id}
                    data-stagger
                    className={i === 0 ? "sm:col-span-2 lg:col-span-2 lg:row-span-2" : ""}
                  >
                    <Link
                      href={cat.href}
                      className={`group relative isolate flex h-full flex-col justify-end overflow-hidden rounded-3xl bg-night p-6 text-warm-white lg:p-8 ${
                        i === 0 ? "min-h-100 lg:min-h-full" : "min-h-60 sm:min-h-80"
                      }`}
                    >
                      <Image
                        src={resolveCategoryImage(cat.slug, cat.image)}
                        alt=""
                        fill
                        sizes={i === 0 ? "(min-width: 1024px) 66vw, 100vw" : "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"}
                        className="-z-10 object-cover transition-transform duration-[1.4s] ease-[cubic-bezier(.2,.7,.2,1)] group-hover:scale-[1.05]"
                      />
                      <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-night/90 via-night/30 to-transparent" />
                      <div className="flex items-end justify-between gap-6">
                        <div>
                          <h3 className={`font-serif font-light leading-[1.08] ${i === 0 ? "text-[clamp(2rem,3.4vw,3.25rem)]" : "text-[26px]"}`}>
                            {cat.name}
                          </h3>
                          {cat.blurb && (
                            <p className="mt-2 max-w-md text-[14px] font-light leading-[1.65] text-warm-white/75">{cat.blurb}</p>
                          )}
                        </div>
                        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-warm-white text-ink transition-transform duration-500 group-hover:-rotate-45">
                          <ArrowIcon />
                        </span>
                      </div>
                    </Link>
                  </div>
                ))}
              </StaggerReveal>
            ) : (
              <p className="px-2 text-[15px] text-ink-muted lg:px-6">
                Kitchen &amp; Bath categories are being prepared, please check back shortly.
              </p>
            )}
          </div>
        </section>

        <section id="finishes" aria-labelledby="kb-finishes" className="scroll-mt-28 bg-ivory px-3 pb-20 text-ink sm:px-4 lg:pb-28">
          <div className="mx-auto grid max-w-400 gap-3 lg:grid-cols-[1.35fr_1fr]">
            <div className="rounded-[28px] bg-night p-8 text-warm-white lg:p-14">
              <Eyebrow>A single language of finish</Eyebrow>
              <h2 id="kb-finishes" className="mt-6 max-w-xl font-serif text-[clamp(2rem,3.4vw,3.25rem)] font-light leading-[1.05]">
                Choose once. <em className="text-[#ead7b1]">Carry it through.</em>
              </h2>
              <p className="mt-5 max-w-lg text-[15px] font-light leading-[1.75] text-warm-muted">
                From the kitchen faucet to the shower valve to the towel bar, every Kitchen &amp; Bath piece comes in the
                same four finishes, so nothing in the room is approximate.
              </p>
              <ul className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {FINISHES.map((f) => (
                  <li key={f.name} className="rounded-2xl border border-warm-white/10 p-4">
                    <span aria-hidden className={`block size-12 rounded-full ring-1 ring-warm-white/15 ${f.swatch}`} />
                    <span className="mt-4 block text-[13px]">{f.name}</span>
                  </li>
                ))}
              </ul>
            </div>
            <ul className="grid gap-3">
              {ASSURANCES.map((a, i) => (
                <li key={a.title} className="flex gap-5 rounded-[28px] bg-white p-7 ring-1 ring-ink/6 lg:p-8">
                  <span className="font-serif text-[28px] leading-none text-gold-ink">0{i + 1}</span>
                  <span>
                    <span className="block font-serif text-[22px] leading-tight">{a.title}</span>
                    <span className="mt-2 block text-[14px] leading-[1.7] text-ink-muted">{a.body}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {featured.length > 0 && (
          <section aria-labelledby="kb-products" className="bg-ivory text-ink">
            <div className="mx-auto max-w-400 px-3 pb-20 sm:px-4 lg:pb-28">
              <div className="mb-8 flex flex-wrap items-end justify-between gap-6 px-2 lg:mb-10 lg:px-6">
                <h2 id="kb-products" className="font-serif text-[clamp(2rem,3.6vw,3.25rem)] font-light leading-[1.04]">
                  In the department now.
                </h2>
                <Link
                  href={SHOP_ALL}
                  className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-ink-muted transition-colors hover:text-ink"
                >
                  Shop all <ArrowIcon size={12} />
                </Link>
              </div>
              <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {featured.map((p) => (
                  <li key={p.id}>
                    <ProductTile product={p} />
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        <section aria-labelledby="kb-consult" className="bg-ivory px-3 pb-20 text-ink sm:px-4 lg:pb-28">
          <div className="mx-auto grid max-w-400 overflow-hidden rounded-[28px] bg-gold-bright lg:grid-cols-2">
            <div className="flex flex-col p-8 lg:p-14">
              <Eyebrow tone="ink">Kitchen &amp; bath consultation</Eyebrow>
              <h2 id="kb-consult" className="mt-6 font-serif text-[clamp(2rem,3.4vw,3.25rem)] font-light leading-[1.05]">
                Planning a renovation or a new build?
              </h2>
              <p className="mt-5 max-w-md text-[15px] leading-[1.75] text-ink/75">
                Our consultants specify complete suites, matching finishes and sizes across every fixture in the room,
                and send you one list to order from.
              </p>
              <div className="mt-10 flex flex-wrap gap-3 lg:mt-auto lg:pt-10">
                <PillLink href="/contact" variant="dark">
                  Book a consultation
                </PillLink>
                <PillLink href="/trade" variant="outline-dark">
                  Trade pricing
                </PillLink>
              </div>
            </div>
            <div className="relative min-h-80">
              <Image
                src="/kitchen-bath/promo.jpg"
                alt="A finished bathroom with coordinated fixtures"
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover"
              />
            </div>
          </div>
        </section>

        <ClosingCta />
      </main>

      <Footer />
    </>
  );
}

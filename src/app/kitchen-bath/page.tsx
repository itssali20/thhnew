import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Reveal from "@/components/ui/Reveal";
import SectionDivider from "@/components/ui/SectionDivider";
import { resolveCategoryImage } from "@/lib/category-images";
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

/** Why THH, mirrors the assurances used across the rest of the site. */
const ASSURANCES = [
  {
    title: "Solid Brass Construction",
    body: "Cast bodies and precision cartridges, not plated zinc, rated for a lifetime of daily use.",
  },
  {
    title: "Finishes That Hold",
    body: "PVD and powder-coated finishes tested against tarnish, corrosion and daily cleaning.",
  },
  {
    title: "Coordinated Suites",
    body: "Every finish is matched across faucets, showers and accessories so a room reads as one.",
  },
];

export default async function KitchenBathPage() {
  // Seeds the department the first time this page is served, so the section
  // is live the moment it deploys without a manual admin step. Idempotent,
  // and it never overwrites an admin's later edits (see ensureKitchenBathTaxonomy).
  await ensureKitchenBathTaxonomy();
  const categories = await getKitchenBathCategories();

  return (
    <>
      <Header />

      <main className="bg-night text-warm-white">
        {/* ── Hero, large lifestyle image ── */}
        <section className="relative min-h-[88vh] flex items-end overflow-hidden pt-27.5 lg:pt-30">
          <div className="absolute inset-0">
            <Image
              src={resolveCategoryImage(KITCHEN_BATH_SLUG, null)}
              alt="A luxury kitchen and bath interior by THH Living"
              fill
              priority
              className="object-cover object-center"
              sizes="100vw"
            />
            {/* Top gradient gives the eyebrow/header clear separation from the
                fixed nav above it, matching the depth used on the other
                full-bleed heroes (see DarkHero) rather than sitting flush. */}
            <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-night/80 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-night via-night/70 to-night/40" />
            <div className="absolute inset-0 vignette" />
          </div>

          <div className="relative z-10 w-full max-w-[1500px] mx-auto px-6 lg:px-12 pb-16 lg:pb-24">
            <Reveal variant="fade-up">
              <p className="text-[12px] tracking-[0.32em] uppercase font-semibold text-gold-soft mb-6">
                {KITCHEN_BATH_LABEL}
              </p>
              <h1 className="font-serif text-[clamp(2.6rem,6.5vw,5.2rem)] font-light leading-[1.03] tracking-tight max-w-4xl">
                Where the house
                <br />
                is used the most.
              </h1>
              <p className="mt-7 text-[16px] lg:text-[18px] font-light text-warm-white/85 leading-[1.8] max-w-2xl">
                Solid brass sinks, faucets, shower systems and hardware, held to
                the same standard as everything else we build, in matte black,
                brushed gold, chrome and brushed nickel.
              </p>
            </Reveal>
          </div>
        </section>

        {/* ── Categories ── */}
        <section className="px-6 lg:px-12 py-16 lg:py-24">
          <div className="max-w-[1500px] mx-auto">
            <Reveal>
              <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-10 lg:mb-14">
                <div>
                  <p className="text-[12px] tracking-[0.32em] uppercase font-semibold text-gold-soft mb-5">
                    Shop the Department
                  </p>
                  <h2 className="font-serif text-4xl lg:text-[52px] font-light leading-[1.05] tracking-tight">
                    Every Fixture, Considered
                  </h2>
                </div>
                <Link
                  href={`/collections?category=${KITCHEN_BATH_SLUG}`}
                  className="link-underline text-[11px] tracking-[0.24em] uppercase font-light text-warm-muted hover:text-warm-white transition-colors w-fit"
                >
                  View Everything
                </Link>
              </div>
            </Reveal>

            {categories.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
                {categories.map((cat, i) => (
                  <Reveal key={cat.id} delay={(i % 3) * 90}>
                    <Link href={cat.href} className="group block">
                      <div className="relative aspect-[4/3] overflow-hidden bg-night-soft">
                        <Image
                          src={resolveCategoryImage(cat.slug, cat.image)}
                          alt={cat.name}
                          fill
                          className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105"
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-night/85 via-night/15 to-transparent transition-opacity duration-500 group-hover:from-night" />
                      </div>
                      <div className="pt-5">
                        <h3 className="font-serif text-[22px] lg:text-[24px] font-light text-warm-white leading-snug group-hover:text-gold-soft transition-colors duration-300">
                          {cat.name}
                        </h3>
                        {cat.blurb && (
                          <p className="mt-2 text-[14px] font-light text-warm-muted leading-[1.7]">
                            {cat.blurb}
                          </p>
                        )}
                        <span className="mt-3 inline-block text-[11px] tracking-[0.22em] uppercase font-light text-gold-soft/90 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                          Shop {cat.name} →
                        </span>
                      </div>
                    </Link>
                  </Reveal>
                ))}
              </div>
            ) : (
              <p className="text-[15px] font-light text-warm-muted">
                Kitchen &amp; Bath categories are being prepared, please check back shortly.
              </p>
            )}
          </div>
        </section>

        {/* ── Finishes ── */}
        <SectionDivider from="night" to="night-soft" variant="curve" />
        <section className="bg-night-soft px-6 lg:px-12 py-16 lg:py-24">
          <div className="max-w-[1500px] mx-auto">
            <Reveal>
              <div className="max-w-2xl mb-12">
                <p className="text-[12px] tracking-[0.32em] uppercase font-semibold text-gold-soft mb-5">
                  A Single Language of Finish
                </p>
                <h2 className="font-serif text-4xl lg:text-[46px] font-light leading-[1.08] tracking-tight mb-6">
                  Matched across the whole room.
                </h2>
                <p className="text-[15px] lg:text-base font-light text-warm-muted leading-[1.85]">
                  Choose a finish once and carry it from the kitchen faucet to the
                  shower valve to the towel bar. Every Kitchen &amp; Bath piece is
                  offered in the same four finishes, so nothing in the room is
                  approximate.
                </p>
              </div>
            </Reveal>

            <div className="grid grid-cols-2 lg:grid-cols-3 gap-px bg-hairline border border-hairline">
              {ASSURANCES.map((item) => (
                <div key={item.title} className="bg-night-soft p-8 lg:p-10">
                  <h3 className="text-[15px] font-normal text-warm-white mb-3">{item.title}</h3>
                  <p className="text-[14px] font-light text-warm-muted leading-[1.7]">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Closing ── */}
        <section className="px-6 lg:px-12 py-20 lg:py-28 text-center">
          <Reveal>
            <h2 className="font-serif text-3xl lg:text-[44px] font-light leading-[1.1] tracking-tight max-w-3xl mx-auto mb-8">
              Planning a kitchen or bath?
            </h2>
            <p className="text-[15px] lg:text-base font-light text-warm-muted leading-[1.85] max-w-xl mx-auto mb-10">
              Our consultants specify complete suites for renovations and new
              builds, matching finishes across every fixture in the room.
            </p>
            <Link
              href="/contact"
              className="inline-flex items-center justify-center gap-3 bg-warm-white text-night text-[11px] tracking-[0.24em] uppercase font-medium px-10 py-5 hover:bg-gold-soft transition-colors duration-300"
            >
              Book a Consultation →
            </Link>
          </Reveal>
        </section>
      </main>

      <Footer />
    </>
  );
}

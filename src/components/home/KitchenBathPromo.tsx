import Image from "next/image";
import Link from "next/link";
import Reveal from "@/components/ui/Reveal";

/**
 * Homepage promotion for the Kitchen & Bath department. Split layout (image
 * one side, copy the other) so it reads as a distinct department next to the
 * full-bleed lighting sections above it, rather than as another lighting
 * banner. Deliberately its own photo (a dark, minimal bath) rather than
 * reusing the department hero image, so the homepage and the landing page
 * don't show the same shot back to back.
 */
export default function KitchenBathPromo() {
  return (
    <section className="bg-night-soft border-y border-hairline">
      <div className="max-w-[1500px] mx-auto grid grid-cols-1 lg:grid-cols-2">
        {/* Image */}
        <Reveal variant="fade-left">
          <div className="relative h-[46vh] min-h-[340px] lg:h-full lg:min-h-[560px] overflow-hidden">
            <Image
              src="/kitchen-bath/promo.jpg"
              alt="A luxury kitchen and bath interior fitted by THH Living"
              fill
              className="object-cover object-center"
              sizes="(max-width: 1024px) 100vw, 50vw"
            />
            <div className="absolute inset-0 bg-night/25" />
          </div>
        </Reveal>

        {/* Copy */}
        <Reveal variant="fade-right" delay={120}>
          <div className="flex h-full flex-col justify-center px-6 lg:px-16 py-16 lg:py-24">
            <p className="text-[12px] tracking-[0.32em] uppercase font-semibold text-gold-soft mb-6">
              New Department
            </p>
            <h2 className="font-serif text-4xl lg:text-[52px] font-light text-warm-white leading-[1.06] tracking-tight mb-7">
              Kitchen &amp; Bath
            </h2>
            <p className="text-[15px] lg:text-base font-light text-warm-muted leading-[1.85] max-w-xl mb-10">
              Sinks, faucets, shower systems and accessories in solid brass,
              finished in matte black, brushed gold, chrome and brushed nickel.
              The same standard as our lighting, applied to the rooms that get
              used the most.
            </p>
            <Link
              href="/kitchen-bath"
              className="group inline-flex w-fit items-center gap-3 bg-warm-white text-night text-[11px] tracking-[0.24em] uppercase font-medium px-10 py-5 hover:bg-gold-soft transition-colors duration-300"
            >
              Shop Kitchen &amp; Bath
              <span className="transition-transform duration-300 group-hover:translate-x-1">→</span>
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

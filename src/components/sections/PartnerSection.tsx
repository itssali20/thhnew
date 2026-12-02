import Image from "next/image";
import Link from "next/link";

export default function PartnerSection() {
  return (
    <section className="bg-night py-24 lg:py-32 px-6 lg:px-14">
      <div className="max-w-[1440px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-[2fr_3fr] gap-14 lg:gap-24 items-center">
          {/* Left: Content */}
          <div>
            <h2 className="font-serif text-4xl lg:text-5xl font-light text-warm-white leading-tight mb-7">
              Partner With Us.
            </h2>
            <p className="text-[15px] lg:text-base font-normal text-warm-muted leading-[1.85] mb-10 max-w-sm">
              Join the THH Living Trade Program for exclusive access to specification tools, bespoke finishes, and preferential pricing for architects and designers.
            </p>

            {/* Dual buttons */}
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/inquire"
                className="inline-block bg-warm-white text-night text-[11px] tracking-[0.24em] uppercase font-medium px-8 py-4 hover:bg-gold-soft transition-colors duration-300"
              >
                Apply Now
              </Link>
              <Link
                href="/media-kit"
                className="inline-block border border-warm-white/30 text-warm-white text-[11px] tracking-[0.24em] uppercase font-light px-8 py-4 hover:bg-warm-white hover:text-night transition-all duration-300"
              >
                Download Media Kit
              </Link>
            </div>
          </div>

          {/* Right: B&W material photo */}
          <div className="relative">
            <div className="relative aspect-[4/3] overflow-hidden grayscale img-zoom">
              <Image
                src="https://picsum.photos/seed/tth-partner-materials/900/700"
                alt="THH Living material integrity, marble, wood, blueprints"
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 55vw"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

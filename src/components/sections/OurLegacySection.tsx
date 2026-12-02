import Image from "next/image";
import Link from "next/link";

export default function OurLegacySection() {
  return (
    <section className="bg-night py-24 lg:py-32 px-6 lg:px-14">
      <div className="max-w-[1440px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-[2fr_3fr] gap-14 lg:gap-24 items-center">
          {/* Left: Text */}
          <div>
            <p className="text-[11px] tracking-[0.24em] uppercase text-warm-muted font-light mb-6">
              Our Legacy
            </p>
            <h2 className="font-serif text-4xl lg:text-5xl font-light text-warm-white leading-tight mb-8">
              Crafting the Invisible Bound.
            </h2>
            <p className="text-[15px] lg:text-base font-normal text-warm-muted leading-[1.85] mb-5">
              At THH Living, we view lighting not as a utility, but as the final stroke of an architect&rsquo;s pen. Founded on the principle that the most profound designs are felt before they are seen, we dedicate our practice to the mastery of shadow and focus.
            </p>
            <p className="text-[15px] lg:text-base font-normal text-warm-muted leading-[1.85] mb-11">
              Every fixture is a testament to material integrity, utilizing brushed brass, honed stone, and clinical-grade optics to ensure that the light doesn&rsquo;t just illuminate, it transforms.
            </p>
            <Link
              href="/collections"
              className="inline-block bg-warm-white text-night text-[11px] tracking-[0.24em] uppercase font-medium px-10 py-4 hover:bg-gold-soft transition-colors duration-300"
            >
              Explore the Archive
            </Link>
          </div>

          {/* Right: B&W image + overlapping quote card */}
          <div className="relative mt-8 lg:mt-0">
            <div className="relative aspect-[4/5] overflow-hidden grayscale">
              <Image
                src="https://picsum.photos/seed/tth-legacy-house/900/1100"
                alt="Our legacy, architectural precision"
                fill
                className="object-cover object-center"
                sizes="(max-width: 1024px) 100vw, 55vw"
              />
            </div>

            {/* Overlapping quote card */}
            <div className="absolute -bottom-5 left-0 lg:-left-6 bg-night-card border border-hairline px-6 py-7 max-w-[270px] shadow-[0_8px_30px_rgba(0,0,0,0.5)]">
              <p className="text-[11px] tracking-[0.22em] uppercase font-light text-gold-soft mb-3">
                Philosophy in Practice
              </p>
              <p className="font-serif italic text-warm-white text-[14px] leading-[1.85]">
                &ldquo;Precision is the difference between a house and a home that breathes.&rdquo;
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

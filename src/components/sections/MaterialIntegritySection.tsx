import Image from "next/image";
import Link from "next/link";
import Reveal from "@/components/ui/Reveal";

function LightbulbIcon() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="text-gold-soft"
    >
      <path d="M15 14c.2-1 .7-1.7 1.5-2.5C17.8 10.1 19 8.2 19 6a7 7 0 0 0-14 0c0 2.2 1.2 4.1 2.5 5.5.8.8 1.3 1.5 1.5 2.5" />
      <path d="M9 18h6" />
      <path d="M10 22h4" />
    </svg>
  );
}

export default function MaterialIntegritySection() {
  return (
    <section className="bg-night py-24 lg:py-28 px-6 lg:px-14">
      <div className="max-w-[1440px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-start">
          {/* Left: Image + caption + description */}
          <Reveal variant="fade-left">
          <div>
            <div className="relative aspect-[4/3] overflow-hidden mb-7 img-zoom">
              <Image
                src="/heroimage.png"
                alt="Material Integrity"
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            </div>
            <h3 className="font-serif italic text-2xl font-light text-warm-white mb-3">
              Material Integrity
            </h3>
            <p className="text-[15px] lg:text-base font-normal text-warm-muted leading-[1.8] max-w-sm">
              Sourced from the finest quarries and foundries, our materials are chosen for their ability to age with grace.
            </p>
          </div>
          </Reveal>

          {/* Right: Dark atelier card, pushed down to align with lower image area */}
          <Reveal variant="fade-right" delay={140}>
          <div className="lg:pt-16 xl:pt-20">
            <div className="bg-night-card border border-hairline p-10 lg:p-12 flex flex-col justify-between min-h-[280px]">
              <LightbulbIcon />

              <div className="mt-auto pt-10">
                <p className="text-[15px] lg:text-base font-normal text-warm-muted leading-[1.85] mb-7">
                  For projects that demand a singular vision, our design team offers guided lighting consultations.
                </p>
                <Link
                  href="/contact"
                  className="text-[11px] tracking-[0.24em] uppercase font-light text-gold-soft border-b border-gold-soft/40 pb-0.5 hover:border-gold-soft transition-colors"
                >
                  Inquire Now
                </Link>
              </div>
            </div>
          </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

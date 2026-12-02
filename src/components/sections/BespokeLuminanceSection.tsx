import Image from "next/image";
import Link from "next/link";
import Reveal from "@/components/ui/Reveal";

export default function BespokeLuminanceSection() {
  return (
    <section className="bg-cream py-24 lg:py-32 px-6 lg:px-14">
      <div className="max-w-[1440px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-24 items-center">
          {/* Left: Content */}
          <Reveal variant="fade-left">
          <div>
            <p className="text-[11px] tracking-[0.24em] uppercase text-muted font-light mb-6">
              Lighting Design Services
            </p>
            <h2 className="font-serif text-4xl lg:text-5xl font-light text-ink leading-tight mb-7">
              Bespoke Luminance
              <br />
              Choreography
            </h2>
            <p className="text-[13px] font-light text-muted leading-[1.9] max-w-sm mb-10">
              Elite lighting design for global estates. Our team creates multi-layered strategies that harmonize with site topography to create unparalleled experiences of arrival and rest.
            </p>
            <Link
              href="/luminance-choreography"
              className="inline-block border border-ink text-ink text-[11px] tracking-[0.24em] uppercase font-light px-10 py-4 hover:bg-ink hover:text-white transition-all duration-300"
            >
              Private Consultation
            </Link>
          </div>
          </Reveal>

          {/* Right: Product image */}
          <Reveal variant="fade-right" delay={120}>
          <div className="relative">
            <div className="relative aspect-[3/4] overflow-hidden bg-[#e8e5e0] img-zoom">
              <Image
                src="/background.png"
                alt="Bespoke luminaire"
                fill
                className="object-contain p-10"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            </div>
          </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

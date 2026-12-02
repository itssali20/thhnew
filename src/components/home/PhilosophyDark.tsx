import Image from "next/image";
import Reveal from "@/components/ui/Reveal";

export default function PhilosophyDark() {
  return (
    <section className="bg-[#F5F1E8] py-14 lg:py-20 px-6 lg:px-12">
      <div className="max-w-[1500px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-14 lg:gap-24 items-center">

          {/* Left: copy */}
          <Reveal variant="fade-left">
            <p className="text-[12px] tracking-[0.32em] uppercase font-semibold text-gold-soft mb-6">
              The House of THH
            </p>
            <h2 className="font-serif text-4xl lg:text-[54px] font-light text-[#1C1813] leading-[1.08] tracking-tight mb-8">
                Lighting as the final stroke of an architect&apos;s pen.
            </h2>
            <p className="text-[15px] lg:text-base font-normal text-[#8B8172] leading-[1.9] max-w-2xl mb-10">
              We view lighting not as a utility, but as the most profound layer
              of a space, felt before it is seen. Every fixture is engineered in
              brushed metal, honed stone, and clinical-grade optics so the light
              doesn&apos;t merely illuminate. It transforms.
            </p>
          </Reveal>

          {/* Right: image with floating accent */}
          <Reveal variant="fade-right" delay={140}>
            <div className="relative">
              <div className="relative aspect-[4/5] overflow-hidden img-zoom">
                <Image
                  src="/enhanced-house.png"
                  alt="Luxury home with architectural outdoor lighting by THH Living"
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              </div>
              {/* gold accent frame */}
              <div className="absolute -bottom-5 -left-5 w-40 h-40 border border-gold-soft/40 -z-0" />
              <div className="absolute -top-5 -right-5 w-24 h-24 bg-gold/10 blur-2xl animate-glow" />
            </div>
          </Reveal>

        </div>
      </div>
    </section>
  );
}

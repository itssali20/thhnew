import Image from "next/image";
import Reveal from "@/components/ui/Reveal";

export default function CollectionsPhilosophySection() {
  return (
    <section className="grid grid-cols-1 lg:grid-cols-2">
      {/* Left: Full-bleed image */}
      <Reveal variant="fade-left" className="relative aspect-[4/3] lg:aspect-auto lg:min-h-[520px]">
        <div className="absolute inset-0 overflow-hidden img-zoom">
          <Image
            src="/house2.png"
            alt="The Art of Shadow, architectural lighting"
            fill
            className="object-cover object-center"
            sizes="(max-width: 1024px) 100vw, 50vw"
          />
        </div>
      </Reveal>

      {/* Right: Content (light / ivory) */}
      <Reveal variant="fade-right" delay={120} className="bg-ivory flex flex-col justify-center px-10 lg:px-16 xl:px-24 py-16 lg:py-20">
        <p className="text-[12px] tracking-[0.3em] uppercase text-gold-ink font-semibold mb-6">
          Philosophy
        </p>

        <h2 className="font-serif text-4xl lg:text-5xl font-light text-ink leading-tight mb-6">
          The Art of
          <br />
          Shadow
        </h2>

        {/* Divider */}
        <div className="w-10 h-px bg-gold-ink/60 mb-8" />

        <p className="text-[15.5px] lg:text-base font-normal text-ink-muted leading-[1.85] max-w-sm">
          Precision is not just about the light we see, but the shadows we design. Our Architectural Collections are crafted to vanish into the structure, allowing the interplay of contrast to define the living space.
        </p>
      </Reveal>
    </section>
  );
}

import Image from "next/image";
import Reveal from "@/components/ui/Reveal";

export default function PhilosophySection() {
  return (
    <section className="bg-obsidian py-24 lg:py-32 px-6 lg:px-14">
      <div className="max-w-[1440px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-24 items-center">
          {/* Left: Text */}
          <Reveal variant="fade-left">
          <div>
            <p className="text-[11px] tracking-[0.24em] uppercase text-muted font-light mb-10">
              The Philosophy
            </p>
            <h2 className="font-serif italic text-white text-4xl lg:text-6xl font-light leading-tight mb-8">
              The Transformation
              <br />
              of Space
            </h2>
            <p className="text-[13px] font-light text-muted leading-[1.9] max-w-sm mb-10">
              We approach lighting as a subtractive art. By choreographing shadow and intensity, we sculpt physical structures into sanctuaries of light.
            </p>
            <div className="w-14 h-px bg-muted/40" />
          </div>
          </Reveal>

          {/* Right: Image + Quote overlay */}
          <Reveal variant="fade-right" delay={120}>
          <div className="relative">
            <div className="relative aspect-[4/3] overflow-hidden img-zoom">
              <Image
                src="/house.png"
                alt="The Philosophy of Space"
                fill
                className="object-cover grayscale"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            </div>

            {/* Floating quote card, overlaps bottom-left of image */}
            <div className="absolute -bottom-8 left-0 lg:-left-8 bg-gold p-7 max-w-[280px] shadow-2xl">
              <p className="font-serif italic text-white text-[15px] leading-[1.8]">
                &ldquo;The most powerful light allows the architecture to speak for itself, with absolute clarity.&rdquo;
              </p>
            </div>
          </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

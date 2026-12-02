import Image from "next/image";
import Link from "next/link";
import Reveal from "@/components/ui/Reveal";

export default function ClosingCta() {
  return (
    <section className="relative bg-night py-16 lg:py-24 px-6 lg:px-12 overflow-hidden">
      {/* Background scene */}
      <div className="absolute inset-0">
        <Image
          src="/water.png"
          alt=""
          fill
          aria-hidden
          className="object-cover object-center"
          sizes="100vw"
        />
        {/* Cinematic dark overlays for legibility */}
        <div className="absolute inset-0 bg-night/20" />
        <div className="absolute inset-0 bg-gradient-to-t from-night/90 via-night/40 to-night/55" />
        <div className="absolute inset-0 vignette" />
      </div>

      {/* ambient glows */}
      <div className="absolute top-1/4 left-1/4 w-80 h-80 rounded-full bg-gold/8 blur-[140px] animate-glow" />
      <div className="absolute bottom-1/4 right-1/4 w-72 h-72 rounded-full bg-gold/6 blur-[120px] animate-glow [animation-delay:2s]" />

      <div className="relative z-10 max-w-3xl mx-auto text-center">
        <Reveal variant="zoom">
          <p className="text-[12px] tracking-[0.32em] uppercase font-semibold text-gold-soft mb-8">
            Begin the Conversation
          </p>
          <h2 className="font-serif text-[clamp(2.2rem,6vw,4.5rem)] font-light text-warm-white leading-[1.05] tracking-tight mb-4">
            Elevate your home.
          </h2>
          <h2 className="font-serif italic text-[clamp(2.2rem,6vw,4.5rem)] font-light text-gold-gradient leading-[1.05] tracking-tight mb-10">
            Elevate your life.
          </h2>
          <p className="text-[15px] lg:text-base font-normal text-warm-muted leading-[1.85] max-w-md mx-auto mb-12">
            Work directly with our lighting consultants to craft a bespoke plan
            tailored to your space, your architecture, and your vision.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/contact"
              className="group inline-flex items-center justify-center gap-3 bg-warm-white text-night text-[11px] tracking-[0.24em] uppercase font-medium px-10 py-5 hover:bg-gold-soft transition-colors duration-300"
            >
              Book a Consultation
              <span className="transition-transform duration-300 group-hover:translate-x-1">→</span>
            </Link>
            <Link
              href="/collections"
              className="inline-flex items-center justify-center border border-warm-white/25 text-warm-white text-[11px] tracking-[0.24em] uppercase font-light px-10 py-5 hover:border-gold-soft hover:text-gold-soft transition-colors duration-300"
            >
              Browse Collections
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

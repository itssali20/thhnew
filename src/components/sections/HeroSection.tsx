import Image from "next/image";
import Link from "next/link";

export default function HeroSection() {
  return (
    <section className="relative w-full h-screen min-h-[600px] flex items-center justify-center overflow-hidden">
      {/* Background image, slow Ken Burns settle on load */}
      <div className="absolute inset-0 animate-kenburns">
        <Image
          src="/hero.png"
          alt="Architectural lighting hero"
          fill
          className="object-cover object-center"
          priority
          sizes="100vw"
        />
        {/* Dark overlay, matches the muted dark tone of the design */}
        <div className="absolute inset-0 bg-black/70" />
      </div>

      {/* Content, staggered entrance */}
      <div className="relative z-10 text-center text-white px-6 max-w-5xl mx-auto">
        <h1 className="font-serif font-light leading-none mb-6">
          <span className="block text-[52px] sm:text-[68px] lg:text-[84px] tracking-tight animate-rise [animation-delay:200ms]">
            The Art of
          </span>
          <span className="block text-[58px] sm:text-[76px] lg:text-[96px] italic tracking-tight -mt-2 animate-rise [animation-delay:380ms]">
            Architectural Night
          </span>
        </h1>

        <p className="text-[11px] sm:text-[12px] tracking-[0.28em] uppercase font-light mb-12 max-w-md mx-auto leading-[2] opacity-85 animate-rise [animation-delay:560ms]">
          Precision-engineered lighting instruments designed to reveal the emotional resonance of modern architecture.
        </p>

        <div className="animate-rise [animation-delay:740ms]">
          <Link
            href="/collections"
            className="inline-flex items-center gap-4 border border-white/70 text-white text-[11px] tracking-[0.24em] uppercase font-light px-10 py-4 hover:bg-white hover:text-obsidian hover:gap-6 transition-all duration-300"
          >
            The Collection <span className="text-base leading-none">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

import Image from "next/image";

export default function CollectionsHeroSection() {
  return (
    <section className="relative w-full h-[60vh] min-h-[440px] overflow-hidden">
      {/* Background image */}
      <div className="absolute inset-0 animate-kenburns">
        <Image
          src="/lamp.png"
          alt="The Architectural Collections"
          fill
          className="object-cover object-center"
          priority
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-black/70" />
      </div>

      {/* Content, bottom left */}
      <div className="absolute bottom-12 left-6 lg:bottom-16 lg:left-16 text-white">
        {/* Decorative rule */}
        <div className="w-10 h-[1.5px] bg-white/70 mb-7 animate-fade-in [animation-delay:150ms]" />

        <h1 className="font-serif italic font-light text-5xl sm:text-6xl lg:text-7xl leading-none mb-5 max-w-2xl animate-rise [animation-delay:250ms]">
          The Architectural Collections
        </h1>

        <p className="text-[10px] sm:text-[11px] tracking-[0.3em] uppercase font-light opacity-80 animate-rise [animation-delay:450ms]">
          Light as an Extension of Architecture.
        </p>
      </div>
    </section>
  );
}

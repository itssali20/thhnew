import Image from "next/image";

export default function AboutHeroSection() {
  return (
    <section className="relative w-full h-screen min-h-[620px] flex items-center justify-center overflow-hidden">
      {/* Background image */}
      <div className="absolute inset-0">
        <Image
          src="https://picsum.photos/seed/tth-about-hero/1920/1080"
          alt="Where Light Becomes Architecture"
          fill
          className="object-cover object-center"
          priority
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-black/65" />
      </div>

      {/* Decorative vertical bar, left edge */}
      <div className="absolute left-8 lg:left-12 top-1/2 -translate-y-1/2 w-px h-20 bg-white/25" />

      {/* Content */}
      <div className="relative z-10 text-center text-white px-6 max-w-6xl mx-auto">
        <h1 className="font-serif italic font-light leading-tight tracking-tight mb-7 text-5xl sm:text-6xl lg:text-7xl xl:text-[88px]">
          Where Light Becomes Architecture.
        </h1>
        <p className="text-[13px] font-light text-white/65 max-w-xs mx-auto leading-[1.9] tracking-wide">
          Defining space through the quiet refinement of precision-engineered luminance.
        </p>
      </div>
    </section>
  );
}

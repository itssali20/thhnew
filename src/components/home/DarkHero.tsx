import Link from "next/link";
import Hero3D from "./Hero3D";

export default function DarkHero() {
  return (
    <section className="relative h-screen min-h-[640px] w-full overflow-hidden bg-night">
      {/* Interactive 3D showroom background (image fallback handled inside) */}
      <Hero3D />

      {/* Light gradient, only top & bottom, so the full showroom stays visible */}
      <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-night/80 to-transparent pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-night via-night/55 to-transparent pointer-events-none" />

      {/* SEO heading (visually hidden, the showroom sign is the visual headline) */}
      <h1 className="sr-only">THH Living, Luxury Outdoor Lighting, Landscape & Ceiling Fans</h1>

      {/* Bottom content bar, kept low so it never covers the showroom sign */}
      <div className="absolute inset-x-0 bottom-0 z-10 max-w-[1500px] mx-auto px-6 lg:px-12 pb-12 lg:pb-16">
        <p className="text-[12px] tracking-[0.32em] uppercase font-semibold text-gold-soft mb-5 animate-rise [animation-delay:150ms]">
          Luxury Outdoor Living · Outdoor Living. Refined.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 animate-rise [animation-delay:300ms]">
          <Link
            href="/collections"
            className="group inline-flex items-center justify-center gap-3 bg-warm-white text-night text-[11px] tracking-[0.24em] uppercase font-medium px-10 py-5 hover:bg-gold-soft transition-colors duration-300"
          >
            Explore the Collection
            <span className="transition-transform duration-300 group-hover:translate-x-1">→</span>
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center justify-center gap-3 border border-warm-white/40 text-warm-white text-[11px] tracking-[0.24em] uppercase font-light px-10 py-5 hover:border-gold-soft hover:text-gold-soft transition-colors duration-300 backdrop-blur-sm"
          >
            Book a Consultation
          </Link>
        </div>
      </div>
    </section>
  );
}

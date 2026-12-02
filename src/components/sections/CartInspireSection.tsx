import Image from "next/image";
import Link from "next/link";

export default function CartInspireSection() {
  return (
    <section className="relative min-h-[420px] lg:min-h-[460px] flex items-center">
      {/* Background image */}
      <div className="absolute inset-0 z-0">
        <Image
          src="https://picsum.photos/seed/tth-cart-inspire/1440/460"
          alt=""
          fill
          className="object-cover object-center"
          sizes="100vw"
        />
      </div>

      {/* White card overlay, left-anchored */}
      <div className="relative z-10 w-full px-6 lg:px-14 py-16">
        <div className="max-w-[1440px] mx-auto">
          <div className="max-w-[520px] bg-night/85 backdrop-blur-md border border-hairline px-10 lg:px-14 py-12 lg:py-16">
            <h2 className="font-serif italic text-4xl lg:text-[46px] font-light text-warm-white leading-[1.18] tracking-tight mb-7">
              Thoughtfully Chosen.
              <br />
              Beautifully Designed.
            </h2>
            <p className="text-[15px] lg:text-base font-normal text-warm-muted leading-[1.85] mb-10 max-w-[340px]">
              Lighting is more than a finishing touch, it defines atmosphere, enhances architecture, and transforms how a space feels.
            </p>
            <Link
              href="/collections"
              className="inline-block border border-warm-white/30 text-warm-white text-[11px] tracking-[0.24em] uppercase font-light px-8 py-4 hover:bg-warm-white hover:text-night transition-all duration-300"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

import Link from "next/link";
import Reveal from "@/components/ui/Reveal";
import { getActiveHomeBanner } from "@/lib/home-banner";

const ALIGN: Record<string, { items: string; text: string; gradient: string }> = {
  left: {
    items: "items-start",
    text: "text-left",
    gradient: "bg-gradient-to-r from-night/85 via-night/55 to-transparent",
  },
  center: {
    items: "items-center",
    text: "text-center",
    gradient: "bg-gradient-to-t from-night/85 via-night/45 to-night/55",
  },
  right: {
    items: "items-end",
    text: "text-right",
    gradient: "bg-gradient-to-l from-night/85 via-night/55 to-transparent",
  },
};

export default async function PromoBanner() {
  const banner = await getActiveHomeBanner();
  if (!banner) return null;

  const a = ALIGN[banner.align] ?? ALIGN.left;

  return (
    <section className="relative h-[70vh] min-h-[460px] w-full overflow-hidden bg-night">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={banner.imageUrl}
        alt={banner.heading}
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
      <div className={`absolute inset-0 ${a.gradient}`} />

      <div className="relative z-10 h-full max-w-[1500px] mx-auto px-6 lg:px-14 flex">
        <div className={`flex flex-col justify-center w-full ${a.items}`}>
          <Reveal variant="fade-up">
            <div className={`max-w-2xl ${a.text}`}>
              {banner.eyebrow && (
                <p className="text-[12px] tracking-[0.32em] uppercase font-semibold text-gold-soft mb-5">
                  {banner.eyebrow}
                </p>
              )}
              <h2 className="font-serif text-[clamp(2.2rem,5.5vw,4.4rem)] font-light text-warm-white leading-[1.05] tracking-tight">
                {banner.heading}
              </h2>
              {banner.body && (
                <p className="mt-6 text-[15px] lg:text-[16px] font-light text-warm-white/85 leading-[1.8] max-w-xl">
                  {banner.body}
                </p>
              )}
              {banner.ctaLabel && banner.ctaHref && (
                <div className="mt-9">
                  <Link
                    href={banner.ctaHref}
                    className="inline-block bg-warm-white text-night text-[11px] tracking-[0.24em] uppercase font-medium px-10 py-4 hover:bg-gold-soft transition-colors duration-300"
                  >
                    {banner.ctaLabel}
                  </Link>
                </div>
              )}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

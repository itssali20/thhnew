import { getActiveHomeBanner } from "@/lib/home-banner";
import PillLink from "@/components/ui/PillLink";

const ALIGN: Record<string, { box: string; shade: string }> = {
  left: {
    box: "items-start text-left",
    shade: "bg-[linear-gradient(90deg,rgba(15,13,10,0.85)_0%,rgba(15,13,10,0.45)_50%,transparent_80%)]",
  },
  center: {
    box: "items-center text-center",
    shade: "bg-[radial-gradient(ellipse_at_center,rgba(15,13,10,0.7),rgba(15,13,10,0.35))]",
  },
  right: {
    box: "items-end text-right",
    shade: "bg-[linear-gradient(270deg,rgba(15,13,10,0.85)_0%,rgba(15,13,10,0.45)_50%,transparent_80%)]",
  },
};

/** The admin-managed homepage banner (Admin → Home Banner), shown only while active. */
export default async function HomeBanner() {
  const banner = await getActiveHomeBanner();
  if (!banner) return null;
  const align = ALIGN[banner.align] ?? ALIGN.left;

  return (
    <section aria-label={banner.heading} className="bg-ivory px-3 pb-24 sm:px-4 lg:pb-32">
      <div className="relative isolate mx-auto flex min-h-120 max-w-400 overflow-hidden rounded-[32px] bg-night text-warm-white">
        {/* eslint-disable-next-line @next/next/no-img-element -- admin uploads may live on any host */}
        <img src={banner.imageUrl} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" />
        <div aria-hidden className={`absolute inset-0 -z-10 ${align.shade}`} />
        <div className={`flex w-full flex-col justify-center gap-6 p-8 sm:p-12 lg:p-16 ${align.box}`}>
          {banner.eyebrow && (
            <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-gold-bright">{banner.eyebrow}</p>
          )}
          <h2 className="max-w-2xl font-serif text-[clamp(2.2rem,5vw,4.4rem)] font-light leading-[1.04] tracking-[-0.02em]">
            {banner.heading}
          </h2>
          {banner.body && <p className="max-w-xl text-[16px] font-light leading-[1.8] text-warm-white/85">{banner.body}</p>}
          {banner.ctaLabel && banner.ctaHref && (
            <PillLink href={banner.ctaHref} className="mt-2">
              {banner.ctaLabel}
            </PillLink>
          )}
        </div>
      </div>
    </section>
  );
}

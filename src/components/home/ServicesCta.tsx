import Link from "next/link";
import Reveal from "@/components/ui/Reveal";

export default function ServicesCta() {
  return (
    <section aria-label="Design services" className="bg-night px-5 py-20 sm:px-8 lg:px-14 lg:py-32">
      <div className="mx-auto grid max-w-360 gap-5 lg:grid-cols-2">
        <Reveal className="h-full">
          <div className="flex h-full min-h-95 flex-col justify-between gap-14 border border-warm-white/14 p-8 lg:p-14">
            <div>
              <p className="mb-5 text-[12px] font-semibold uppercase tracking-[0.42em] text-gold-bright">Concierge</p>
              <h2 className="font-serif text-[clamp(2rem,3.4vw,3rem)] font-normal leading-[1.1] text-warm-white">
                A lighting designer, on call.
              </h2>
              <p className="mt-5 max-w-115 text-[16px] leading-[1.8] text-warm-muted">
                Share your plans or photos and we&apos;ll specify fixtures, placement and colour temperature for the whole
                property.
              </p>
            </div>
            <Link
              href="/concierge"
              className="group inline-flex h-13.5 items-center gap-3 self-start border border-warm-white/40 px-6.5 text-[13px] font-semibold uppercase tracking-[0.16em] text-warm-white transition-colors duration-300 hover:border-warm-white/70 hover:bg-warm-white/10"
            >
              Book a Consultation
              <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-1">→</span>
            </Link>
          </div>
        </Reveal>
        <Reveal delay={120} className="h-full">
          <div className="flex h-full min-h-95 flex-col justify-between gap-14 bg-gold-bright p-8 text-ink lg:p-14">
            <div>
              <p className="mb-5 text-[12px] font-bold uppercase tracking-[0.42em] text-[#4a3a22]">Trade Program</p>
              <h2 className="font-serif text-[clamp(2rem,3.4vw,3rem)] font-normal leading-[1.1]">
                For designers, architects &amp; builders.
              </h2>
              <p className="mt-5 max-w-115 text-[16px] leading-[1.8] text-[#2e2618]">
                Trade pricing applied automatically at checkout, plus project support from first sketch to final install.
              </p>
            </div>
            <Link
              href="/trade"
              className="group inline-flex h-13.5 items-center gap-3 self-start bg-ink px-6.5 text-[13px] font-bold uppercase tracking-[0.16em] text-ivory transition-colors duration-300 hover:bg-[#3a3128]"
            >
              Apply to the Trade
              <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-1">→</span>
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

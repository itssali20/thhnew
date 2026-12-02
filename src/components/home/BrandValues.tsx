import type { ReactNode } from "react";
import Reveal from "@/components/ui/Reveal";
import { getDefaultWarrantyTerm } from "@/lib/warranty-terms";

function WeatherIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 17.58A5 5 0 0 0 18 8h-1.26A8 8 0 1 0 4 16.25" />
      <line x1="8" y1="16" x2="8.01" y2="16" />
      <line x1="8" y1="20" x2="8.01" y2="20" />
      <line x1="12" y1="18" x2="12.01" y2="18" />
      <line x1="12" y1="22" x2="12.01" y2="22" />
      <line x1="16" y1="16" x2="16.01" y2="16" />
      <line x1="16" y1="20" x2="16.01" y2="20" />
    </svg>
  );
}

function MarineIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 18s1-1 4-1 5 2 8 2 4-1 4-1" />
      <path d="M3 14s1-1 4-1 5 2 8 2 4-1 4-1" />
      <path d="M3 10s1-1 4-1 5 2 8 2 4-1 4-1" />
      <path d="M12 3v4" />
      <path d="M8 5l4-2 4 2" />
    </svg>
  );
}

function SmartIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="2" width="14" height="20" rx="2" />
      <path d="M12 18h.01" />
      <path d="M8.5 6.5A5 5 0 0 1 15.5 6.5" />
      <path d="M6 9a6 6 0 0 1 12 0" />
    </svg>
  );
}

function WarrantyIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function ProIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}

export default async function BrandValues() {
  const warranty = await getDefaultWarrantyTerm();

  const VALUES: { icon: ReactNode; title: string; body: string }[] = [
    {
      icon: <WeatherIcon />,
      title: "Built for the Outdoors",
      body: "Engineered and tested for exterior installation. Each fixture lists its own IP and weather rating.",
    },
    {
      icon: <MarineIcon />,
      title: "Durable Construction",
      body: "Corrosion-resistant aluminum bodies and hardened outdoor finishes, built to endure the elements.",
    },
    {
      icon: <SmartIcon />,
      title: "Smart Control Ready",
      body: "Select fixtures offer app and voice control, see each product for its supported platforms.",
    },
    {
      icon: <WarrantyIcon />,
      title: warranty.label,
      body: warranty.text,
    },
    {
      icon: <ProIcon />,
      title: "Professional Grade",
      body: "Engineered to professional installation standards for designers and contractors.",
    },
  ];

  return (
    <section className="bg-ivory py-14 lg:py-20 px-6 lg:px-12">
      <div className="max-w-[1500px] mx-auto">
        <Reveal>
          <div className="text-center mb-10 lg:mb-12">
            <p className="text-[12px] tracking-[0.4em] uppercase font-semibold text-gold-ink mb-5">
              Built Different
            </p>
            <h2 className="font-serif text-4xl lg:text-[52px] font-light text-ink leading-[1.06] tracking-tight">
              Why Professionals Choose THH Living
            </h2>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-px bg-line-light border border-line-light">
          {VALUES.map((v, i) => (
            <Reveal key={v.title} delay={i * 80}>
              <div className="bg-ivory group px-8 py-12 lg:py-14 flex flex-col items-start gap-6 h-full hover:bg-ivory-soft transition-colors duration-500">
                <span className="text-gold-ink">{v.icon}</span>
                <div>
                  <p className="text-[13px] tracking-[0.22em] uppercase font-semibold text-ink mb-3.5">
                    {v.title}
                  </p>
                  <p className="text-[15.5px] font-normal text-ink-muted leading-[1.8]">
                    {v.body}
                  </p>
                </div>
                <span className="mt-auto block w-7 h-px bg-gold-ink/40 group-hover:w-14 transition-all duration-500" />
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

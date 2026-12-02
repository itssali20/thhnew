import type { ReactNode } from "react";
import Link from "next/link";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Reveal from "@/components/ui/Reveal";
import SectionDivider from "@/components/ui/SectionDivider";

interface SupportPageProps {
  eyebrow: string;
  title: string;
  intro: string;
  children: ReactNode;
  /** Closing call-to-action */
  ctaTitle?: string;
  ctaText?: string;
  ctaHref?: string;
  ctaLabel?: string;
}

export default function SupportPage({
  eyebrow,
  title,
  intro,
  children,
  ctaTitle = "Still have questions?",
  ctaText = "Our client concierge is available to assist with any inquiry, from specification to installation.",
  ctaHref = "/contact",
  ctaLabel = "Contact Concierge",
}: SupportPageProps) {
  return (
    <>
      <Header />

      <main className="bg-ivory pt-27.5 lg:pt-30 text-ink">
        {/* Breadcrumb */}
        <div className="px-6 lg:px-14 py-4 border-b border-line-light">
          <div className="max-w-[1100px] mx-auto flex items-center gap-2 text-[11px] tracking-[0.24em] uppercase font-medium">
            <Link href="/" className="text-ink-muted hover:text-ink transition-colors">
              Home
            </Link>
            <span className="text-ink-dim">/</span>
            <span className="text-ink-muted">Client Care</span>
            <span className="text-ink-dim">/</span>
            <span className="text-ink">{title}</span>
          </div>
        </div>

        {/* Hero (light) */}
        <section className="px-6 lg:px-14 pt-16 lg:pt-24 pb-12 lg:pb-16">
          <div className="max-w-[760px] mx-auto">
            <Reveal>
              <p className="text-[12px] tracking-[0.32em] uppercase font-semibold text-gold-ink mb-6">
                {eyebrow}
              </p>
              <h1 className="font-serif text-[40px] sm:text-5xl lg:text-[58px] font-normal text-ink leading-[1.08] tracking-tight mb-8">
                {title}
              </h1>
              <div className="w-12 h-px bg-gold-ink mb-8" />
              <p className="text-[15px] lg:text-[17px] font-normal text-ink-muted leading-[1.9] max-w-[560px]">
                {intro}
              </p>
            </Reveal>
          </div>
        </section>

        {/* Content */}
        <section className="bg-ivory px-6 lg:px-14 pt-2 pb-20 lg:pb-28">
          <div className="max-w-[760px] mx-auto">{children}</div>
        </section>

        {/* Closing CTA */}
        <SectionDivider from="ivory" to="night-soft" variant="curve" />
        <section className="bg-night-soft px-6 lg:px-14 py-20 lg:py-24">
          <div className="max-w-[560px] mx-auto text-center">
            <Reveal>
              <h2 className="font-serif text-3xl lg:text-[38px] font-light text-warm-white leading-tight mb-5">
                {ctaTitle}
              </h2>
              <p className="text-[15px] lg:text-base font-normal text-warm-muted leading-[1.85] mb-9">
                {ctaText}
              </p>
              <Link
                href={ctaHref}
                className="inline-block bg-warm-white text-night text-[11px] tracking-[0.24em] uppercase font-medium px-12 py-5 hover:bg-gold-soft transition-colors duration-300"
              >
                {ctaLabel}
              </Link>
            </Reveal>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}

/* ── Content helpers ── */

export function InfoBlock({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <Reveal>
      <div className="border-t border-line-light pt-8 mb-12 last:mb-0">
        <h2 className="font-serif text-2xl lg:text-[28px] font-light text-ink mb-5 leading-snug">
          {title}
        </h2>
        <div className="space-y-4 text-[15.5px] lg:text-base font-normal text-ink-muted leading-[1.85]">
          {children}
        </div>
      </div>
    </Reveal>
  );
}

export function InfoList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          <span className="text-gold-ink mt-px shrink-0">✦</span>
          <span className="text-[15.5px] lg:text-base font-normal text-ink-muted leading-[1.8]">
            {item}
          </span>
        </li>
      ))}
    </ul>
  );
}

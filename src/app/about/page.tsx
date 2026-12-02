import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Reveal from "@/components/ui/Reveal";
import SectionDivider from "@/components/ui/SectionDivider";
import TrustBar from "@/components/home/TrustBar";

export const metadata: Metadata = {
  title: "About Us, THH Living",
  description:
    "THH Living curates premium outdoor lighting, modern ceiling fans, smart controls, and outdoor living essentials, designed in Miami, shipped nationwide across the U.S.",
};

/* ── Icon ── */

function LanternIcon() {
  return (
    <svg
      width="28"
      height="36"
      viewBox="0 0 28 36"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="text-gold-ink mx-auto"
      aria-hidden="true"
    >
      <line x1="14" y1="0" x2="14" y2="6" />
      <rect x="4" y="6" width="20" height="22" rx="2" />
      <line x1="4" y1="12" x2="24" y2="12" />
      <line x1="14" y1="28" x2="14" y2="36" />
      <line x1="10" y1="34" x2="18" y2="34" />
      <line x1="8" y1="16" x2="8" y2="24" />
      <line x1="20" y1="16" x2="20" y2="24" />
    </svg>
  );
}

export default function AboutPage() {
  return (
    <>
      <Header />

      <main className="pt-27.5 lg:pt-30">

        {/* ── Hero ─────────────────────────────────────────── */}
        <section className="relative h-[88vh] min-h-[560px] flex items-center justify-center overflow-hidden">
          <div className="absolute inset-0 animate-kenburns">
            <Image
              src="/scenes/modern-home-dusk.jpg"
              alt="THH Living, luxury outdoor lighting at dusk"
              fill
              priority
              className="object-cover"
              sizes="100vw"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-night via-night/40 to-night/55" />
          <div className="relative z-10 text-center px-6 max-w-4xl mx-auto">
            <h1 className="font-serif italic text-[34px] sm:text-[48px] md:text-[64px] lg:text-[80px] font-light text-white leading-[1.08] tracking-tight mb-6 lg:whitespace-nowrap animate-rise [animation-delay:200ms]">
              Outdoor Living. Refined.
            </h1>
            <p className="text-[13px] md:text-[16px] font-light text-white/60 leading-relaxed tracking-wide max-w-md mx-auto animate-rise [animation-delay:420ms]">
              Premium lighting, ceiling fans, and smart outdoor essentials for
              patios, gardens, terraces, and pool areas.
            </p>
          </div>

          {/* Vertical rule left accent */}
          <div className="absolute bottom-12 left-8 lg:left-14 w-px h-16 bg-white/20" />
        </section>

        {/* ── Legacy (light / ivory) ───────────────────────── */}
        <SectionDivider from="night" to="ivory" variant="arch" />
        <section className="bg-ivory px-6 lg:px-14 pt-12 pb-24 lg:pb-32">
          <div className="max-w-[1440px] mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-14 lg:gap-20 items-start">

              {/* Left: copy */}
              <Reveal variant="fade-left">
              <div className="lg:pt-6">
                <p className="text-[12px] tracking-[0.32em] uppercase font-semibold text-gold-ink mb-8">
                  Our Story
                </p>
                <h2 className="font-serif text-[38px] md:text-[48px] lg:text-[54px] font-light text-ink leading-[1.1] tracking-tight mb-10">
                  Built for the Way<br />We Live Outside.
                </h2>
                <div className="space-y-5 text-[15.5px] lg:text-base font-normal text-ink-muted leading-[1.85] max-w-[440px]">
                  <p>
                    THH Living was founded on a simple belief: outdoor spaces
                    should be just as beautiful, comfortable, and inspiring as
                    the interiors we call home. Today, patios, gardens,
                    terraces, and pool areas are no longer extensions of a
                    house, they&apos;re where people gather, entertain, and
                    make memories.
                  </p>
                  <p>
                    We carefully curate premium outdoor lighting, modern
                    ceiling fans, and smart controls to help every space feel
                    welcoming, functional, and timeless, guided by one
                    philosophy: beautiful design should never compromise
                    quality, and quality should never compromise design.
                  </p>
                </div>
                <Link
                  href="/collections"
                  className="inline-block mt-10 bg-ink text-ivory text-[12px] tracking-[0.22em] uppercase font-medium px-8 py-4 hover:bg-gold-ink transition-colors duration-300"
                >
                  Explore Our Collections
                </Link>
              </div>
              </Reveal>

              {/* Right: image + quote overlay */}
              <Reveal variant="fade-right" delay={140}>
              <div className="relative">
                <div className="relative aspect-[4/5] overflow-hidden img-zoom">
                  <Image
                    src="/products/cylinder-wall-sconce-rgbcw/1.jpg"
                    alt="THH Living RGBCW cylinder wall sconce illuminating an outdoor wall"
                    fill
                    className="object-cover"
                    sizes="(max-width: 1024px) 100vw, 50vw"
                  />
                </div>

                {/* Quote card, anchored to bottom-left, hanging off the corner */}
                <div className="absolute -bottom-7 left-2 sm:-left-7 lg:-left-10 w-[calc(100%-2rem)] sm:w-[280px] bg-white border border-line-light p-6 shadow-[0_18px_40px_rgba(40,30,15,0.12)]">
                  <p className="text-[11px] tracking-[0.24em] uppercase font-semibold text-gold-ink mb-3">
                    Our Philosophy
                  </p>
                  <p className="font-serif italic text-[16px] font-light text-ink leading-relaxed">
                    &ldquo;Beautiful design should never compromise quality,
                    and quality should never compromise design.&rdquo;
                  </p>
                </div>
              </div>
              </Reveal>

            </div>
          </div>
        </section>

        {/* ── Why THH Living ───────────────────────────────── */}
        <TrustBar />

        {/* ── Philosophy Pillars (dark) ────────────────────── */}
        <SectionDivider from="ivory" to="night-soft" variant="curve" />
        <section className="bg-night-soft px-6 lg:px-14 pt-12 pb-24 lg:pb-32">
          <div className="max-w-[1440px] mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-16 lg:gap-20">

              {/* 01 */}
              <Reveal>
              <div>
                <div className="flex items-baseline gap-4 mb-6">
                  <span className="font-serif text-[48px] font-light text-warm-white/20 leading-none">
                    01
                  </span>
                  <h3 className="font-serif text-[26px] md:text-[30px] font-light text-warm-white leading-tight">
                    Designed for Modern Outdoor Living
                  </h3>
                </div>
                <p className="text-[15px] lg:text-base font-normal text-warm-muted leading-[1.8] mb-10 max-w-[400px]">
                  Our collections are inspired by the elegance of luxury
                  residential design while remaining practical for everyday
                  living. We believe the right lighting, airflow, and
                  atmosphere can completely transform how a space feels, 
                  from a quiet pathway to a full backyard retreat.
                </p>
                <div className="relative aspect-[4/3] overflow-hidden img-zoom">
                  <Image
                    src="/scenes/pool.jpg"
                    alt="Landscape and hardscape lighting around a pool at dusk"
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 50vw"
                  />
                </div>
              </div>
              </Reveal>

              {/* 02 */}
              <Reveal delay={160}>
              <div>
                <div className="flex items-baseline gap-4 mb-6">
                  <span className="font-serif text-[48px] font-light text-warm-white/20 leading-none">
                    02
                  </span>
                  <h3 className="font-serif text-[26px] md:text-[30px] font-light text-warm-white leading-tight">
                    Curated Without Compromise
                  </h3>
                </div>
                <p className="text-[15px] lg:text-base font-normal text-warm-muted leading-[1.8] mb-10 max-w-[400px]">
                  Every item offered through THH Living is selected to meet
                  our standards for craftsmanship, reliability, and design
                  excellence, backed by our 5-Year Warranty and dedicated
                  support before and after purchase.
                </p>
                <div className="relative aspect-[4/3] overflow-hidden img-zoom">
                  <Image
                    src="/products/modern-linear-wall-light-rgbcw/1.jpg"
                    alt="Modern linear outdoor wall lighting on a contemporary home"
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 50vw"
                  />
                </div>
              </div>
              </Reveal>

            </div>
          </div>
        </section>

        {/* ── Brand Quote (light / ivory) ──────────────────── */}
        <SectionDivider from="night-soft" to="ivory-soft" variant="arch" />
        <section className="bg-ivory-soft px-6 lg:px-14 py-24 lg:py-32 text-center">
          <div className="max-w-[820px] mx-auto">
            <Reveal variant="zoom">
              <LanternIcon />
              <blockquote className="font-serif italic text-[28px] md:text-[38px] lg:text-[48px] font-light text-ink leading-[1.2] tracking-tight mt-10 mb-8">
                &ldquo;We help customers create spaces where memories are
                made.&rdquo;
              </blockquote>
              <p className="text-[12px] tracking-[0.24em] uppercase font-semibold text-gold-ink">
                THH Living · Based in Miami, Serving the Nation
              </p>
            </Reveal>
          </div>
        </section>

        {/* ── Trade Partner (dark) ─────────────────────────── */}
        <SectionDivider from="ivory-soft" to="night" variant="curve" />
        <section className="bg-night px-6 lg:px-14 pt-12 pb-24 lg:pb-32">
          <div className="max-w-[1440px] mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-14 lg:gap-20 items-center">

              {/* Left: copy */}
              <Reveal variant="fade-left">
              <div>
                <h2 className="font-serif text-[38px] md:text-[48px] font-light text-warm-white leading-[1.1] tracking-tight mb-6">
                  Partner With Us.
                </h2>
                <p className="text-[15px] lg:text-base font-normal text-warm-muted leading-[1.8] max-w-[420px] mb-10">
                  The THH Trade Program is built for interior designers,
                  landscape designers, architects, builders, contractors, and
                  outdoor installers, with preferential pricing from 15% to
                  25% off, a dedicated dashboard, and priority support.
                </p>
                <div className="flex flex-wrap gap-4">
                  <Link
                    href="/trade"
                    className="bg-warm-white text-night text-[11px] tracking-[0.22em] uppercase font-medium px-7 py-4 hover:bg-gold-soft transition-colors duration-300"
                  >
                    Apply Now
                  </Link>
                  <Link
                    href="/contact"
                    className="border border-warm-white/30 text-warm-white text-[11px] tracking-[0.22em] uppercase font-light px-7 py-4 hover:bg-warm-white hover:text-night transition-colors duration-300"
                  >
                    Have Questions?
                  </Link>
                </div>
              </div>
              </Reveal>

              {/* Right: image */}
              <Reveal variant="fade-right" delay={140}>
              <div className="relative aspect-[4/3] overflow-hidden img-zoom">
                <Image
                  src="/products/landscape-lighting-kit/1.jpg"
                  alt="THH Living landscape lighting kit with transformer"
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              </div>
              </Reveal>

            </div>
          </div>
        </section>

      </main>

      <Footer />
    </>
  );
}

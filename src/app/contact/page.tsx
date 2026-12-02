import type { Metadata } from "next";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ContactMainSection from "@/components/sections/ContactMainSection";
import ContactFaqSection from "@/components/sections/ContactFaqSection";
import Reveal from "@/components/ui/Reveal";
import SectionDivider from "@/components/ui/SectionDivider";

export const metadata: Metadata = {
  title: "Contact, THH Living",
  description:
    "Reach out to our design concierge for bespoke commissions, trade partnerships, or general inquiries.",
};

export default function ContactPage() {
  return (
    <>
      <Header />

      <main className="pt-27.5 lg:pt-30">
        {/* Hero heading */}
        <section className="bg-night px-6 lg:px-14 pt-16 lg:pt-24 pb-10 lg:pb-14">
          <div className="max-w-[1440px] mx-auto">
            <p className="text-[12px] tracking-[0.32em] uppercase font-semibold text-gold-soft mb-6 animate-fade-in [animation-delay:60ms]">
              Get in Touch
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[56px] xl:text-[64px] font-light text-warm-white leading-[1.1] tracking-tight mb-6 max-w-2xl animate-rise [animation-delay:120ms]">
              Let&apos;s Create Something Exceptional.
            </h1>
            <p className="text-[15px] lg:text-[17px] font-light text-warm-muted leading-[1.8] max-w-lg animate-fade-in [animation-delay:250ms]">
              Whether you&apos;re specifying a single fixture or lighting an entire
              residence, our concierge team is here to help, from first sketch to
              final install.
            </p>
          </div>
        </section>

        <Reveal>
          <ContactMainSection />
        </Reveal>
        <SectionDivider from="night" to="ivory" variant="curve" />
        <Reveal>
          <ContactFaqSection />
        </Reveal>
        <SectionDivider from="ivory" to="night" variant="curve" />
      </main>

      <Footer />
    </>
  );
}

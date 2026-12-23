import type { Metadata } from "next";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import PageHero, { PageHeroCard } from "@/components/layout/PageHero";
import ContactMainSection from "@/components/sections/ContactMainSection";
import ContactFaqSection from "@/components/sections/ContactFaqSection";

export const metadata: Metadata = {
  title: "Contact, THH Living",
  description:
    "Reach out to our design concierge for bespoke commissions, trade partnerships, or general inquiries.",
};

export default function ContactPage() {
  return (
    <>
      <Header />

      <main className="bg-night">
        <PageHero
          eyebrow="Get in touch"
          title={
            <>
              Let&apos;s create something
              <br />
              <em>exceptional.</em>
            </>
          }
          intro="Whether you're specifying a single fixture or lighting an entire residence, our concierge team is here to help, from first sketch to final install."
          image="/showroom.png"
          crumbs={[{ label: "Home", href: "/" }, { label: "Contact" }]}
          aside={
            <>
              <PageHeroCard href="mailto:info@thhliving.com" eyebrow="Email us" title="info@thhliving.com" tone="gold" className="flex-1" />
              <div className="grid flex-1 grid-cols-2 gap-3">
                <PageHeroCard href="/concierge" eyebrow="Concierge" title="Whole-home help" tone="ivory" />
                <PageHeroCard href="/track-order" eyebrow="Orders" title="Track an order" />
              </div>
            </>
          }
        />
        <ContactMainSection />
        <ContactFaqSection />
      </main>

      <Footer />
    </>
  );
}

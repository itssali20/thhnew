import type { Metadata } from "next";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import JournalHeroSection from "@/components/sections/JournalHeroSection";
import LatestStoriesSection from "@/components/sections/LatestStoriesSection";
import JournalNewsletterSection from "@/components/sections/JournalNewsletterSection";
import Reveal from "@/components/ui/Reveal";
import SectionDivider from "@/components/ui/SectionDivider";

export const metadata: Metadata = {
  title: "Journal, THH Living",
  description:
    "Curated stories on architectural lighting, material integrity, and the philosophy of designed environments.",
};

export default function JournalPage() {
  return (
    <>
      <Header />

      <main className="pt-27.5 lg:pt-30">
        <div className="animate-fade-in">
          <JournalHeroSection />
        </div>
        <Reveal>
          <LatestStoriesSection />
        </Reveal>
        <SectionDivider from="ivory" to="night-soft" variant="curve" />
        <Reveal>
          <JournalNewsletterSection />
        </Reveal>
      </main>

      <Footer />
    </>
  );
}

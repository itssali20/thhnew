import type { Metadata } from "next";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import DarkHero from "@/components/home/DarkHero";
import TrustBar from "@/components/home/TrustBar";
import CategoryGrid from "@/components/home/CategoryGrid";
import BestSellers from "@/components/home/BestSellers";
import FeaturedSpotlight from "@/components/home/FeaturedSpotlight";
import ShopBySpace from "@/components/home/ShopBySpace";
import KitchenBathPromo from "@/components/home/KitchenBathPromo";
import EditorialBanner from "@/components/home/EditorialBanner";
import PhilosophyDark from "@/components/home/PhilosophyDark";
import JournalDark from "@/components/home/JournalDark";
import PromoBanner from "@/components/home/PromoBanner";
import ClosingCta from "@/components/home/ClosingCta";
import BrandValues from "@/components/home/BrandValues";

export const metadata: Metadata = {
  title: "THH Living, Luxury Outdoor Lighting, Landscape & Ceiling Fans",
  description:
    "A premium luxury outdoor living experience. Architectural outdoor lighting, landscape lighting, ceiling fans and smart outdoor systems, designed to enhance, built to last.",
};

export default function Home() {
  return (
    <>
      <Header />
      <main className="bg-night">
        <DarkHero />
        <TrustBar />
        <CategoryGrid />
        <BrandValues />
        <BestSellers />
        <FeaturedSpotlight />
        <ShopBySpace />
        <KitchenBathPromo />
        <EditorialBanner />
        <PhilosophyDark />
        <JournalDark />
        <PromoBanner />
        <ClosingCta />
      </main>
      <Footer />
    </>
  );
}

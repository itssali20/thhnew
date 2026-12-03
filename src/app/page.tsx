import type { Metadata } from "next";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Hero from "@/components/home/Hero";
import Manifesto from "@/components/home/Manifesto";
import CollectionsRail from "@/components/home/CollectionsRail";
import ProductEdit from "@/components/home/ProductEdit";
import TrustBar from "@/components/home/TrustBar";
import KitchenBathFeature from "@/components/home/KitchenBathFeature";
import SpacesIndex from "@/components/home/SpacesIndex";
import PromoBanner from "@/components/home/PromoBanner";
import Services from "@/components/home/Services";
import ClosingCta from "@/components/home/ClosingCta";
import { getNavCategories, getActiveSpaces } from "@/lib/taxonomy";
import { getHomeProducts } from "@/lib/home-products";
import { resolveCategoryImage } from "@/lib/category-images";
import { resolveSpaceImage } from "@/lib/space-images";
import { KITCHEN_BATH_SLUG } from "@/lib/kitchen-bath";

export const metadata: Metadata = {
  title: "THH Living, Luxury Outdoor Lighting, Landscape & Ceiling Fans",
  description:
    "A premium luxury outdoor living experience. Architectural outdoor lighting, landscape lighting, ceiling fans and smart outdoor systems, designed to enhance, built to last.",
};

const NO_SCRIPT_MOTION = "[data-motion]{visibility:visible!important}";

export default async function Home() {
  const [categories, spaces, products] = await Promise.all([
    getNavCategories(),
    getActiveSpaces(),
    getHomeProducts(8),
  ]);

  const collections = categories.map((c) => ({
    id: c.id,
    name: c.name,
    href: c.slug === KITCHEN_BATH_SLUG ? "/kitchen-bath" : c.href,
    image: resolveCategoryImage(c.slug, c.image),
    subs: c.children.map((child) => ({ name: child.name, href: child.href })),
  }));

  return (
    <>
      <noscript>
        <style>{NO_SCRIPT_MOTION}</style>
      </noscript>
      <Header />
      <main className="bg-night">
        <Hero />
        <Manifesto />
        <CollectionsRail collections={collections} />
        <ProductEdit products={products} />
        <TrustBar />
        <KitchenBathFeature category={categories.find((c) => c.slug === KITCHEN_BATH_SLUG)} />
        <SpacesIndex spaces={spaces.map((s) => ({ ...s, image: resolveSpaceImage(s.slug) }))} />
        <PromoBanner />
        <Services />
        <ClosingCta />
      </main>
      <Footer />
    </>
  );
}

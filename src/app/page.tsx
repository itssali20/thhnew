import type { Metadata } from "next";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Hero from "@/components/home/hero/Hero";
import TrustMarquee from "@/components/home/TrustMarquee";
import CategoryBento from "@/components/home/CategoryBento";
import ProductShowcase from "@/components/home/ProductShowcase";
import LightFinder from "@/components/home/LightFinder";
import HomeBanner from "@/components/home/HomeBanner";
import KitchenBathCollage from "@/components/home/KitchenBathCollage";
import DesignPlan from "@/components/home/DesignPlan";
import ServicesDuo from "@/components/home/ServicesDuo";
import ClosingCta from "@/components/home/ClosingCta";
import { getNavCategories, getActiveSpaces } from "@/lib/taxonomy";
import { getHomeProducts } from "@/lib/home-products";
import { resolveCategoryImage } from "@/lib/category-images";
import { KITCHEN_BATH_SLUG } from "@/lib/kitchen-bath";

export const metadata: Metadata = {
  title: "THH Living, Luxury Outdoor Lighting, Landscape & Ceiling Fans",
  description:
    "A premium luxury outdoor living experience. Architectural outdoor lighting, landscape lighting, ceiling fans and smart outdoor systems, designed to enhance, built to last.",
};

const NO_SCRIPT_MOTION = "[data-motion]{visibility:visible!important}";

export default async function Home() {
  const [navCategories, spaces, products] = await Promise.all([
    getNavCategories(),
    getActiveSpaces(),
    getHomeProducts(),
  ]);

  const categories = navCategories.map((c) => {
    const isKitchenBath = c.slug === KITCHEN_BATH_SLUG;
    return {
      id: c.id,
      slug: c.slug,
      name: c.name,
      href: isKitchenBath ? "/kitchen-bath" : c.href,
      image: resolveCategoryImage(c.slug, c.image),
      subs: c.children.map((child) => ({ name: child.name, href: child.href })),
      usesSpaces: !isKitchenBath,
    };
  });

  const featured =
    products.find((p) => p.isFeatured) ?? products.find((p) => p.isBestSeller) ?? products[0] ?? null;

  return (
    <>
      <noscript>
        <style>{NO_SCRIPT_MOTION}</style>
      </noscript>
      <Header />
      <main className="bg-night">
        <Hero featured={featured} />
        <TrustMarquee />
        <CategoryBento categories={categories} />
        <ProductShowcase products={products} />
        <LightFinder categories={categories} spaces={spaces.map((s) => ({ slug: s.slug, name: s.name }))} />
        <HomeBanner />
        <KitchenBathCollage category={navCategories.find((c) => c.slug === KITCHEN_BATH_SLUG)} />
        <DesignPlan />
        <ServicesDuo />
        <ClosingCta />
      </main>
      <Footer />
    </>
  );
}

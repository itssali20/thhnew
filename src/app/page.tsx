import type { Metadata } from "next";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import HomeHero from "@/components/home/HomeHero";
import TrustBar from "@/components/home/TrustBar";
import CategoryGrid from "@/components/home/CategoryGrid";
import LightingStudio from "@/components/home/LightingStudio";
import BestSellers from "@/components/home/BestSellers";
import DesignMySpace from "@/components/home/DesignMySpace";
import Showcase3D from "@/components/home/Showcase3D";
import LandscapeBuilder, { type LandscapeKit } from "@/components/home/LandscapeBuilder";
import KitchenBathShowroom from "@/components/home/KitchenBathShowroom";
import PromoBanner from "@/components/home/PromoBanner";
import ServicesCta from "@/components/home/ServicesCta";
import { getNavCategories, getActiveSpaces } from "@/lib/taxonomy";
import { getHomeProducts } from "@/lib/home-products";
import { getProductBySlugAnySource } from "@/lib/db-product";
import { getProductMeta } from "@/lib/product-meta";
import { getViewerTier } from "@/lib/loyalty";
import { KITCHEN_BATH_SLUG } from "@/lib/kitchen-bath";

export const metadata: Metadata = {
  title: "THH Living, Luxury Outdoor Lighting, Landscape & Ceiling Fans",
  description:
    "A premium luxury outdoor living experience. Architectural outdoor lighting, landscape lighting, ceiling fans and smart outdoor systems, designed to enhance, built to last.",
};

const LANDSCAPE_SLUG = "landscape";
const LANDSCAPE_KIT_SLUG = "landscape-lighting-kit";

async function getLandscapeKit(): Promise<LandscapeKit | null> {
  const viewerTier = await getViewerTier();
  const [product, meta] = await Promise.all([
    getProductBySlugAnySource(LANDSCAPE_KIT_SLUG, viewerTier),
    getProductMeta(LANDSCAPE_KIT_SLUG),
  ]);
  if (!product) return null;
  return {
    id: product.id,
    name: product.name,
    image: meta?.image || product.image,
    price: meta?.price ?? product.price,
  };
}

export default async function Home() {
  const [categories, spaces, homeProducts, landscapeKit] = await Promise.all([
    getNavCategories(),
    getActiveSpaces(),
    getHomeProducts(8),
    getLandscapeKit(),
  ]);

  const featured = homeProducts.find((p) => p.isFeatured) ?? homeProducts[0] ?? null;

  return (
    <>
      <Header />
      <main className="bg-night">
        <HomeHero featured={featured} categories={categories} />
        <TrustBar />
        <CategoryGrid categories={categories} spaces={spaces} />
        <LightingStudio />
        <BestSellers products={homeProducts} />
        <DesignMySpace />
        <Showcase3D />
        <LandscapeBuilder
          category={categories.find((c) => c.slug === LANDSCAPE_SLUG)}
          kit={landscapeKit}
        />
        <KitchenBathShowroom category={categories.find((c) => c.slug === KITCHEN_BATH_SLUG)} />
        <PromoBanner />
        <ServicesCta />
      </main>
      <Footer />
    </>
  );
}

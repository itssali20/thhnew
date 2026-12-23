import type { Metadata } from "next";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SearchContent from "@/components/search/SearchContent";
import { getVisibleProducts } from "@/lib/db-product";
import { getProductMetaMap } from "@/lib/product-meta";
import { getViewerTier } from "@/lib/loyalty";

export const metadata: Metadata = {
  title: "Search, THH Living",
  description:
    "Search the THH Living range of luxury architectural lighting, ceiling fans and kitchen & bath by name, room, finish and material.",
};

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const [{ q }, viewerTier] = await Promise.all([searchParams, getViewerTier()]);
  const [products, metaMap] = await Promise.all([getVisibleProducts(viewerTier), getProductMetaMap()]);

  return (
    <>
      <Header />
      <main className="bg-night">
        <SearchContent products={products} metaMap={metaMap} initialQuery={q?.slice(0, 100) ?? ""} />
      </main>
      <Footer />
    </>
  );
}

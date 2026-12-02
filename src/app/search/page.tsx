import type { Metadata } from "next";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SearchContent from "@/components/search/SearchContent";
import { getVisibleProducts } from "@/lib/db-product";
import { getViewerTier } from "@/lib/loyalty";

export const metadata: Metadata = {
  title: "Discover, THH Living",
  description:
    "Explore our curated range of luxury architectural lighting. Filter by category, finish, and material to find your perfect fixture.",
};

export default async function SearchPage() {
  // Fetched server-side, SearchContent is a client component and can't read
  // the DB itself, a deleted product (or an admin-created one, previously
  // missing here entirely) must be reflected before it ever reaches the browser.
  const viewerTier = await getViewerTier();
  const products = await getVisibleProducts(viewerTier);

  return (
    <>
      <Header />
      <main className="pt-27.5 lg:pt-30">
        <div className="animate-rise [animation-delay:100ms]">
          <SearchContent products={products} />
        </div>
      </main>
      <Footer />
    </>
  );
}

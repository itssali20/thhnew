import type { Metadata } from "next";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import CollectionsHeroSection from "@/components/sections/CollectionsHeroSection";
import CollectionsPhilosophySection from "@/components/sections/CollectionsPhilosophySection";
import MaterialIntegritySection from "@/components/sections/MaterialIntegritySection";
import ProductGrid from "@/components/product/ProductGrid";
import { getNavCategories, getActiveSpaces, getActiveStyles, getActiveCollections, getProductTaxonomyMap } from "@/lib/taxonomy";
import { getProductMetaMap } from "@/lib/product-meta";
import { getVisibleProducts } from "@/lib/db-product";
import { getViewerTier } from "@/lib/loyalty";

export const metadata: Metadata = {
  title: "Collections, THH Living",
  description:
    "Explore the THH Living collections, outdoor and indoor lighting, landscape lighting, ceiling fans and smart systems. Precision-engineered, built to last.",
};

interface Props {
  searchParams: Promise<{
    category?: string;
    sub?: string;
    space?: string;
    style?: string;
    collection?: string;
  }>;
}

export default async function CollectionsPage({ searchParams }: Props) {
  const sp = await searchParams;

  const viewerTier = await getViewerTier();
  const [navCategories, spaces, styles, collections, taxonomyMap, metaMap, allProducts] =
    await Promise.all([
      getNavCategories(),
      getActiveSpaces(),
      getActiveStyles(),
      getActiveCollections(),
      getProductTaxonomyMap(),
      getProductMetaMap(),
      getVisibleProducts(viewerTier),
    ]);

  const categoryTabs = navCategories.map((c) => ({
    label: c.name,
    slug: c.slug,
    children: c.children.map((child) => ({ label: child.name, slug: child.slug })),
  }));
  const spaceOptions = spaces.map((s) => ({ label: s.name, slug: s.slug }));
  const styleOptions = styles.map((s) => ({ label: s.name, slug: s.slug }));

  const category = categoryTabs.some((c) => c.slug === sp.category) ? sp.category : undefined;
  const space = spaceOptions.some((s) => s.slug === sp.space) ? sp.space : undefined;
  const style = styleOptions.some((s) => s.slug === sp.style) ? sp.style : undefined;

  // The sub slug and collection slug are validated against the live nav tree
  // and collections list, an admin-created (or renamed/removed) taxonomy
  // takes effect immediately, no code change needed.
  const matchedMain = navCategories.find((c) => c.slug === sp.category);
  const matchedSub = matchedMain?.children.find((child) => child.slug === sp.sub);
  const sub = matchedSub?.slug;
  const subLabel = matchedSub?.name;

  const matchedCollection = collections.find((c) => c.slug === sp.collection);
  const collection = matchedCollection?.slug;
  const collectionLabel = matchedCollection?.name;

  return (
    <>
      <Header />

      <main className="pt-27.5 lg:pt-30 bg-night">
        <CollectionsHeroSection />

        {/* Product catalog */}
        <section className="bg-night py-16 lg:py-24 px-6 lg:px-14">
          <div className="max-w-[1440px] mx-auto">
            <ProductGrid
              products={allProducts}
              taxonomyMap={taxonomyMap}
              metaMap={metaMap}
              categoryTabs={categoryTabs}
              spaceOptions={spaceOptions}
              styleOptions={styleOptions}
              initialCategory={category}
              initialSub={sub}
              initialSubLabel={subLabel}
              initialSpace={space}
              initialStyle={style}
              initialCollection={collection}
              initialCollectionLabel={collectionLabel}
            />
          </div>
        </section>

        <CollectionsPhilosophySection />
        <MaterialIntegritySection />
      </main>

      <Footer />
    </>
  );
}

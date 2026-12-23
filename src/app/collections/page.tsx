import type { Metadata } from "next";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import PageHero, { PageHeroCard } from "@/components/layout/PageHero";
import ProductGrid from "@/components/product/ProductGrid";
import ClosingCta from "@/components/home/ClosingCta";
import { getNavCategories, getActiveSpaces, getActiveStyles, getActiveCollections, getProductTaxonomyMap } from "@/lib/taxonomy";
import { getProductMetaMap } from "@/lib/product-meta";
import { getVisibleProducts } from "@/lib/db-product";
import { getViewerTier } from "@/lib/loyalty";
import { CATEGORY_FALLBACK_IMAGES, resolveCategoryImage } from "@/lib/category-images";

export const metadata: Metadata = {
  title: "Collections, THH Living",
  description:
    "Explore the THH Living collections, outdoor and indoor lighting, landscape lighting, ceiling fans and smart systems. Precision-engineered, built to last.",
};

const DEFAULT_IMAGE = "/scenes/modern-home-dusk.jpg";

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
  const [navCategories, spaces, styles, collections, taxonomyMap, metaMap, allProducts] = await Promise.all([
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

  // Sub and collection slugs are checked against the live, admin-managed
  // taxonomy, so a renamed or removed entry simply stops matching.
  const matchedMain = navCategories.find((c) => c.slug === sp.category);
  const matchedSub = matchedMain?.children.find((child) => child.slug === sp.sub);
  const matchedCollection = collections.find((c) => c.slug === sp.collection);
  const space = spaceOptions.some((s) => s.slug === sp.space) ? sp.space : undefined;
  const style = styleOptions.some((s) => s.slug === sp.style) ? sp.style : undefined;

  const heading = matchedSub?.name ?? matchedCollection?.name ?? matchedMain?.name;
  const heroImage = matchedMain
    ? (matchedSub && CATEGORY_FALLBACK_IMAGES[matchedSub.slug]) || resolveCategoryImage(matchedMain.slug, matchedMain.image)
    : DEFAULT_IMAGE;

  return (
    <>
      <Header />

      <main className="bg-night">
        <PageHero
          eyebrow={matchedMain && heading !== matchedMain.name ? matchedMain.name : "The collections"}
          title={
            heading ? (
              <>
                {heading}, <em>considered.</em>
              </>
            ) : (
              <>
                Every fixture,
                <br />
                <em>every finish.</em>
              </>
            )
          }
          intro="Architectural outdoor and indoor lighting, landscape systems, ceiling fans and kitchen & bath, built to the same standard and finished to be lived with."
          image={heroImage}
          imageAlt=""
          crumbs={[{ label: "Home", href: "/" }, { label: "Collections", href: heading ? "/collections" : undefined }, ...(heading ? [{ label: heading }] : [])]}
          aside={
            <>
              <PageHeroCard href="/special-offers" eyebrow="Special offers" title="Open-box & last-call pieces" tone="gold" className="flex-1" />
              <div className="grid flex-1 grid-cols-2 gap-3">
                <PageHeroCard href="/kitchen-bath" eyebrow="Department" title="Kitchen & Bath" tone="ivory" />
                <PageHeroCard href="/design" eyebrow="Free service" title="Design my space" />
              </div>
            </>
          }
        />

        <section aria-label="Products" className="bg-ivory text-ink">
          <div className="mx-auto max-w-400 px-3 py-16 sm:px-4 lg:py-24">
            <ProductGrid
              products={allProducts}
              taxonomyMap={taxonomyMap}
              metaMap={metaMap}
              categoryTabs={categoryTabs}
              spaceOptions={spaceOptions}
              styleOptions={styleOptions}
              initialCategory={matchedMain?.slug}
              initialSub={matchedSub?.slug}
              initialSubLabel={matchedSub?.name}
              initialSpace={space}
              initialStyle={style}
              initialCollection={matchedCollection?.slug}
              initialCollectionLabel={matchedCollection?.name}
            />
          </div>
        </section>

        <ClosingCta />
      </main>

      <Footer />
    </>
  );
}

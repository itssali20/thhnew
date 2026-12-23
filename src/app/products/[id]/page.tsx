import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { products, CATEGORY_LABELS, rebaseVariantPrices } from "@/data/products";
import { getProductWarrantyTerm } from "@/lib/warranty-terms";
import { getProductMeta, getProductMetaMap } from "@/lib/product-meta";
import { getProductBySlugAnySource, getVisibleProducts } from "@/lib/db-product";
import { getViewerTier } from "@/lib/loyalty";
import { toTileProduct } from "@/lib/product-tile";
import { shipsByLabel } from "@/lib/utils";
import { SITE_URL } from "@/lib/site";
import { get3DConfig } from "@/lib/product-3d";
import { findVariantCategory } from "@/lib/variant-specs";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ProductConfigurator from "@/components/product/ProductConfigurator";
import ProductStorySection from "@/components/sections/ProductStorySection";
import ProductInfoSections from "@/components/sections/ProductInfoSections";
import RelatedProductsSection from "@/components/sections/RelatedProductsSection";
import ProductReviews from "@/components/reviews/ProductReviews";
import ProductRatingBadge from "@/components/reviews/ProductRatingBadge";

const SCHEMA_AVAILABILITY: Record<string, string> = {
  IN_STOCK: "https://schema.org/InStock",
  LOW_STOCK: "https://schema.org/LimitedAvailability",
  OUT_OF_STOCK: "https://schema.org/OutOfStock",
  PRE_ORDER: "https://schema.org/PreOrder",
  COMING_SOON: "https://schema.org/PreOrder",
  BACKORDERED: "https://schema.org/BackOrder",
};

function absoluteUrl(path: string): string {
  return path.startsWith("http") ? path : `${SITE_URL}${path}`;
}

export async function generateStaticParams() {
  return products.map((p) => ({ id: p.id }));
}

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  // Tier-checked even for metadata: an Early Access product's title/
  // description must not leak into page source or link previews for a
  // visitor who can't see the page itself.
  const viewerTier = await getViewerTier();
  const product = await getProductBySlugAnySource(id, viewerTier);
  if (!product) return {};
  // Admin-set SEO fields override the static catalog's, so an edit in the
  // admin panel is actually reflected here, not just stored and ignored.
  const meta = await getProductMeta(product.id);
  return {
    title: meta?.seoTitle || product.seoTitle || `${product.name}, THH Living`,
    description:
      meta?.seoDescription ||
      product.seoDescription ||
      product.shortDescription ||
      product.description ||
      `${product.name}, ${product.material}. Precision-engineered architectural lighting by THH Living.`,
    alternates: {
      canonical: meta?.canonicalUrl || `${SITE_URL}/products/${product.id}`,
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { id } = await params;
  // A direct link is the actual bypass Early Access has to defend against, a
  // below-tier visitor who somehow gets the URL must see the identical 404
  // as one who never knew the product existed, not a partially-rendered page.
  const viewerTier = await getViewerTier();
  const product = await getProductBySlugAnySource(id, viewerTier);

  if (!product) notFound();

  const categoryLabel = CATEGORY_LABELS[product.category];
  const [warranty, meta, metaMap, visibleProducts] = await Promise.all([
    getProductWarrantyTerm(product),
    getProductMeta(product.id),
    getProductMetaMap(),
    getVisibleProducts(viewerTier),
  ]);
  const warrantyLabel = warranty.label.replace(/\s*warranty\s*$/i, "").trim() || warranty.label;
  // Admin-entered Key Features / Technical Specifications override the static
  // catalog's own, only when the admin has actually entered something, an
  // empty DB value never blanks out real copy already in the catalog file.
  const effectiveKeyFeatures = meta?.keyFeatures?.length ? meta.keyFeatures : product.keyFeatures;
  const effectiveSpecs = meta?.specs?.length ? meta.specs : product.specs;
  const effectiveFinishes = meta?.finishes?.length ? meta.finishes : product.finishes;
  // Admin-defined options win outright. Otherwise the catalog's own variants
  // are used, but their hardcoded prices are re-based onto the admin's price:
  // each keeps its original step up or down from the catalog base, so editing
  // the price in the admin panel actually moves every option. Without this a
  // variant's hardcoded price silently overrode the admin's edit, and the
  // change appeared to do nothing on any product with sizes.
  const effectiveVariants = meta?.sizes?.length
    ? meta.sizes
    : rebaseVariantPrices(product.variants, product.price, meta?.price);
  const effectiveStory = meta?.story ?? product.story;
  const isCertified = meta?.isCertified ?? false;
  const showWarrantyBadge = meta?.showWarrantyBadge ?? true;
  const showShippingBadge = meta?.showShippingBadge ?? true;
  const showCheckoutBadge = meta?.showCheckoutBadge ?? true;
  const availability = meta?.availability ?? "IN_STOCK";
  const readyToShip = meta?.readyToShip ?? false;
  // Null when unset or already past, so a forgotten date never shows a stale promise.
  const shipsBy = shipsByLabel(meta?.shipsByDate);
  const specialOffer = meta?.specialOffer;
  const offerBadge: "Open Box" | "Last Call" | undefined = specialOffer?.isLastCall
    ? "Last Call"
    : specialOffer?.isOpenBox
    ? "Open Box"
    : undefined;
  // Live admin-set price, overrides the static catalog price, so an admin
  // edit (including a Thursday Sale / Open Box discount) is actually visible
  // here, not just charged silently at checkout (which already reads the DB).
  const price = meta?.price ?? product.price;
  const freeShippingEligible = meta?.freeShippingEligible ?? false;
  // Live admin-uploaded photos + alt text, override the static catalog's.
  // Applies to both the simple gallery and ProductConfigurator's Overview +
  // extra gallery tiles below, each variant's own size/wattage photo stays
  // static, there's no per-variant DB field for that yet.
  const heroImage = meta?.image || product.image;
  const heroGallery = meta?.gallery ?? product.gallery ?? [];
  const canonicalUrl = meta?.canonicalUrl || `${SITE_URL}/products/${product.id}`;

  // Related: same category, exclude self, max 4. Includes admin-created
  // (DB-only) products alongside the static catalog so they can surface as
  // related items too, not just be found via a direct link. Reads
  // visibleProducts, not the raw static array, a deleted product must never
  // be recommended as "related" even while its own page still exists.
  const related = visibleProducts
    .filter((p) => p.id !== id && p.category === product.category)
    .slice(0, 4);

  // If not enough from same category, pad from others
  const paddedRelated =
    related.length >= 4
      ? related
      : [
          ...related,
          ...visibleProducts
            .filter((p) => p.id !== id && p.category !== product.category)
            .slice(0, 4 - related.length),
        ];

  // "You May Also Like", complementary picks outside the related set,
  // best-sellers surfaced first.
  const relatedIds = new Set(paddedRelated.map((p) => p.id));
  const alsoLike = visibleProducts
    .filter((p) => p.id !== id && !relatedIds.has(p.id))
    .sort((a, b) => Number(!!b.bestSeller) - Number(!!a.bestSeller))
    .slice(0, 4);

  // Product structured data (schema.org/Product) for rich search results.
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description:
      meta?.seoDescription ||
      product.seoDescription ||
      product.shortDescription ||
      product.description ||
      `${product.name}, ${product.material}.`,
    image: [heroImage, ...heroGallery].slice(0, 6).map(absoluteUrl),
    // Real inventory SKU when the product is matched to one, falling back to
    // the static catalog's model number, then the internal id, never blank.
    sku: meta?.sku || product.model || product.id,
    brand: { "@type": "Brand", name: "THH Living" },
    category: categoryLabel,
    ...(product.material ? { material: product.material } : {}),
    offers: {
      "@type": "Offer",
      url: canonicalUrl,
      priceCurrency: "USD",
      price: price.toFixed(2),
      availability: SCHEMA_AVAILABILITY[availability] ?? "https://schema.org/InStock",
      seller: { "@type": "Organization", name: "THH Living" },
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <Header />

      <main className="bg-ivory text-ink">
        <section className="px-3 pb-20 pt-32 sm:px-4 lg:pb-28 lg:pt-37">
          <div className="mx-auto max-w-400">
            <nav aria-label="Breadcrumb" className="mb-5 px-2 lg:px-6">
              <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-ink-muted">
                <li>
                  <Link href="/" className="transition-colors hover:text-ink">
                    Home
                  </Link>
                </li>
                <li aria-hidden className="text-ink-dim">/</li>
                <li>
                  <Link href={`/collections?category=${product.category}`} className="transition-colors hover:text-ink">
                    {categoryLabel}
                  </Link>
                </li>
                <li aria-hidden className="text-ink-dim">/</li>
                <li aria-current="page" className="truncate text-ink">
                  {product.name}
                </li>
              </ol>
            </nav>

            <ProductConfigurator
              product={{ ...product, variants: effectiveVariants }}
              categoryLabel={categoryLabel}
              ratingBadge={<ProductRatingBadge slug={product.id} />}
              warrantyLabel={warrantyLabel}
              availability={availability}
              readyToShip={readyToShip}
              viewer3D={get3DConfig(product.id)}
              hasAr={!!meta?.arModel}
              specialOffer={specialOffer}
              offerBadge={offerBadge}
              metaPrice={meta?.price}
              metaComparePrice={meta?.comparePrice}
              metaImage={heroImage}
              metaGallery={heroGallery}
              metaFinishes={effectiveFinishes}
              metaSku={meta?.sku}
              variantHeading={meta?.variantLabel ?? findVariantCategory(meta?.variantCategory)?.selectorHeading ?? null}
              metaIsCertified={isCertified}
              freeShippingEligible={freeShippingEligible}
              showWarrantyBadge={showWarrantyBadge}
              showShippingBadge={showShippingBadge}
              showCheckoutBadge={showCheckoutBadge}
              productSpecs={effectiveSpecs}
              shipsBy={shipsBy}
            />
          </div>
        </section>

        {effectiveStory && <ProductStorySection story={effectiveStory} />}

        <ProductInfoSections
          keyFeatures={effectiveKeyFeatures}
          specs={effectiveSpecs}
          dimensions={product.dimensions}
          installation={product.installation}
          whatsIncluded={meta?.whatsIncluded ?? product.whatsIncluded}
          docs={meta?.docs}
        />

        <ProductReviews slug={product.id} productName={product.name} productImage={heroImage} />

        <RelatedProductsSection
          title="Pairs well with"
          products={paddedRelated.map((p) => toTileProduct(p, metaMap[p.id]))}
          viewAllHref={`/collections?category=${product.category}`}
        />
        <RelatedProductsSection
          title="You may also like"
          products={alsoLike.map((p) => toTileProduct(p, metaMap[p.id]))}
        />
      </main>

      <Footer />
    </>
  );
}

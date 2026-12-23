import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { products, CATEGORY_LABELS, hasCertificationSpec, rebaseVariantPrices } from "@/data/products";
import { getProductWarrantyTerm } from "@/lib/warranty-terms";
import { getProductMeta } from "@/lib/product-meta";
import { getProductBySlugAnySource, getVisibleProducts } from "@/lib/db-product";
import { getViewerTier } from "@/lib/loyalty";
import AvailabilityBadge from "@/components/product/AvailabilityBadge";
import SpecsCard from "@/components/product/SpecsCard";
import { SITE_URL } from "@/lib/site";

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
import { formatPrice, shipsByLabel } from "@/lib/utils";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ProductGallery from "@/components/product/ProductGallery";
import SpecialOfferNotice from "@/components/product/SpecialOfferNotice";
import { get3DConfig } from "@/lib/product-3d";
import { findVariantCategory } from "@/lib/variant-specs";
import ProductConfigurator from "@/components/product/ProductConfigurator";
import AddToCartButton from "@/components/product/AddToCartButton";
import ViewInArButton from "@/components/product/ViewInArButton";
import WishlistButton from "@/components/product/WishlistButton";
import MemberGate from "@/components/loyalty/MemberGate";
import ProductStorySection from "@/components/sections/ProductStorySection";
import ProductInfoSections from "@/components/sections/ProductInfoSections";
import RelatedProductsSection from "@/components/sections/RelatedProductsSection";
import Reveal from "@/components/ui/Reveal";
import SectionDivider from "@/components/ui/SectionDivider";
import ProductReviews from "@/components/reviews/ProductReviews";
import ProductRatingBadge from "@/components/reviews/ProductRatingBadge";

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

function TruckIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="text-gold-soft shrink-0"
    >
      <rect x="1" y="3" width="15" height="13" rx="1" />
      <path d="M16 8h4l3 5v4h-7V8z" />
      <circle cx="5.5" cy="18.5" r="2.5" />
      <circle cx="18.5" cy="18.5" r="2.5" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="text-gold-soft shrink-0"
    >
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="text-gold-soft shrink-0"
    >
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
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
  const [warranty, meta, visibleProducts] = await Promise.all([
    getProductWarrantyTerm(product),
    getProductMeta(product.id),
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
  const comparePrice = meta?.comparePrice !== undefined ? meta.comparePrice : product.comparePrice;
  const freeShippingEligible = meta?.freeShippingEligible ?? false;
  // Live admin-uploaded photos + alt text, override the static catalog's.
  // Applies to both the simple gallery and ProductConfigurator's Overview +
  // extra gallery tiles below, each variant's own size/wattage photo stays
  // static, there's no per-variant DB field for that yet.
  const heroImage = meta?.image || product.image;
  const heroGallery = meta?.gallery ?? product.gallery ?? [];
  const imageAlt = meta?.imageAltText || product.name;
  const canonicalUrl = meta?.canonicalUrl || `${SITE_URL}/products/${product.id}`;

  // Related: same category, exclude self, max 3. Includes admin-created
  // (DB-only) products alongside the static catalog so they can surface as
  // related items too, not just be found via a direct link. Reads
  // visibleProducts, not the raw static array, a deleted product must never
  // be recommended as "related" even while its own page still exists.
  const related = visibleProducts
    .filter((p) => p.id !== id && p.category === product.category)
    .slice(0, 3);

  // If not enough from same category, pad from others
  const paddedRelated =
    related.length >= 3
      ? related
      : [
          ...related,
          ...visibleProducts
            .filter((p) => p.id !== id && p.category !== product.category)
            .slice(0, 3 - related.length),
        ];

  // "You May Also Like", complementary picks outside the related set,
  // best-sellers surfaced first.
  const relatedIds = new Set(paddedRelated.map((p) => p.id));
  const alsoLike = visibleProducts
    .filter((p) => p.id !== id && !relatedIds.has(p.id))
    .sort((a, b) => Number(!!b.bestSeller) - Number(!!a.bestSeller))
    .slice(0, 3);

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

      <main className="pt-27.5 lg:pt-30 bg-ivory">
        {/* ── Breadcrumb ─────────────────────────────── */}
        <div className="px-6 lg:px-14 py-4 border-b border-line-light">
          <div className="max-w-[1440px] mx-auto flex items-center gap-2 text-[11px] tracking-[0.24em] uppercase font-medium">
            <Link
              href="/"
              className="text-ink-muted hover:text-ink transition-colors"
            >
              Home
            </Link>
            <span className="text-ink-dim">/</span>
            <Link
              href={`/collections?category=${product.category}`}
              className="text-ink-muted hover:text-ink transition-colors"
            >
              {categoryLabel}
            </Link>
            <span className="text-ink-dim">/</span>
            <span className="text-ink">{product.name}</span>
          </div>
        </div>

        {/* ── Product Hero ────────────────────────────── */}
        <section className="px-6 lg:px-14 py-12 lg:py-16">
          <div className="max-w-[1440px] mx-auto animate-fade-in [animation-delay:100ms]">
            {(effectiveVariants && effectiveVariants.length > 0) || (effectiveFinishes && effectiveFinishes.length > 0) ? (
              <ProductConfigurator
                product={{ ...product, variants: effectiveVariants }}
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
                variantHeading={
                  meta?.variantLabel ?? findVariantCategory(meta?.variantCategory)?.selectorHeading ?? null
                }
                metaIsCertified={isCertified}
                showWarrantyBadge={showWarrantyBadge}
                showShippingBadge={showShippingBadge}
                showCheckoutBadge={showCheckoutBadge}
                productSpecs={effectiveSpecs}
                shipsBy={shipsBy}
              />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-[55fr_45fr] gap-10 lg:gap-14 items-start">
                {/* Left: Image gallery */}
                <div>
                  <ProductGallery
                    mainImage={heroImage}
                    gallery={heroGallery}
                    video={product.video}
                    viewer3D={get3DConfig(product.id)}
                    productName={imageAlt}
                    offerBadge={offerBadge}
                  />
                </div>

                {/* Right: Product details */}
                <div className="lg:pt-2 lg:pl-6 xl:pl-10">
                  {/* Name */}
                  <h1 className="font-serif text-4xl lg:text-[52px] font-normal text-ink leading-[1.08] mb-2">
                    {product.name}
                  </h1>
                  {product.subtitle && (
                    <p className="text-[13px] tracking-[0.14em] uppercase font-medium text-gold-ink mb-3">
                      {product.subtitle}
                    </p>
                  )}

                  {/* Rating badge (only shows once reviews exist) */}
                  <ProductRatingBadge slug={product.id} />

                  {/* Short description */}
                  <p className="text-[16px] lg:text-[17px] font-normal text-ink-muted leading-[1.8] mb-7">
                    {product.shortDescription ??
                      product.description ??
                      `A masterpiece of architectural lighting, engineered for precision and designed for spaces that demand character and restraint.`}
                  </p>

                  {/* Divider */}
                  <div className="h-px bg-line-light mb-7" />

                  {/* Price */}
                  <div className="flex items-baseline gap-4 mb-4">
                    <span className="text-[28px] font-medium text-gold-ink">
                      {formatPrice(price)}
                    </span>
                    {comparePrice && comparePrice > price && (
                      <span className="text-[15px] font-light text-ink-dim line-through">
                        {formatPrice(comparePrice)}
                      </span>
                    )}
                  </div>

                  {/* Availability */}
                  <div className="mb-8">
                    <AvailabilityBadge status={availability} readyToShip={readyToShip} variant="light" shipsBy={shipsBy} />
                  </div>

                  {specialOffer && (
                    <SpecialOfferNotice
                      isOpenBox={specialOffer.isOpenBox}
                      openBoxCondition={specialOffer.openBoxCondition}
                      isLastCall={specialOffer.isLastCall}
                      note={specialOffer.note}
                    />
                  )}

                  {/* Add to Cart + Wishlist, gated for members-only pieces */}
                  <MemberGate minTier={product.minTier}>
                    <div className="mb-7 space-y-3">
                      <AddToCartButton slug={product.id} />
                      <WishlistButton slug={product.id} />
                      {meta?.arModel && <ViewInArButton slug={product.id} name={product.name} />}
                    </div>
                  </MemberGate>

                  {/* Trust badges */}
                  <div className="border-t border-line-light pt-6 space-y-4">
                    {/* ETL, shown for an explicit admin flag or a verified Certification spec */}
                    {(isCertified || hasCertificationSpec(effectiveSpecs)) && (
                      <div className="flex items-center gap-3">
                        <Image
                          src="/etl-logo.png"
                          alt="ETL Listed"
                          width={36}
                          height={36}
                          className="flex-shrink-0 opacity-85"
                        />
                        <div>
                          <p className="text-[11px] tracking-[0.18em] uppercase font-semibold text-ink">
                            ETL Certified
                          </p>
                          <p className="text-[11px] font-light text-ink-dim mt-1">
                            Safety tested &amp; listed
                          </p>
                        </div>
                      </div>
                    )}
                    {/* Remaining badges, admin can show any combination of the three */}
                    {(showWarrantyBadge || showShippingBadge || showCheckoutBadge) && (
                      <div
                        className={`grid gap-3 pt-1 ${
                          [showWarrantyBadge, showShippingBadge, showCheckoutBadge].filter(Boolean).length === 1
                            ? "grid-cols-1"
                            : [showWarrantyBadge, showShippingBadge, showCheckoutBadge].filter(Boolean).length === 2
                            ? "grid-cols-2"
                            : "grid-cols-3"
                        }`}
                      >
                        {showWarrantyBadge && (
                          <div className="flex flex-col items-center gap-2 text-center">
                            <ShieldIcon />
                            <span className="text-[11px] tracking-[0.24em] uppercase font-semibold text-ink-muted leading-snug">
                              {warrantyLabel}<br />Warranty
                            </span>
                          </div>
                        )}
                        {showShippingBadge && (
                          <div className="flex flex-col items-center gap-2 text-center">
                            <TruckIcon />
                            <span className="text-[11px] tracking-[0.24em] uppercase font-semibold text-ink-muted leading-snug">
                              {freeShippingEligible ? (
                                <>Complimentary<br />Standard Shipping</>
                              ) : (
                                <>Standard<br />Shipping</>
                              )}
                            </span>
                          </div>
                        )}
                        {showCheckoutBadge && (
                          <div className="flex flex-col items-center gap-2 text-center">
                            <LockIcon />
                            <span className="text-[11px] tracking-[0.24em] uppercase font-semibold text-ink-muted leading-snug">
                              Secure<br />Checkout
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Specs at a glance, mirrors ProductConfigurator's own card */}
                  <SpecsCard specs={effectiveSpecs ?? []} />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ── Story (dark), second section flips to dark ─ */}
        {effectiveStory && (
          <>
            <SectionDivider from="ivory" to="night" variant="curve" />
            <Reveal>
              <ProductStorySection story={effectiveStory} />
            </Reveal>
            <SectionDivider from="night" to="ivory" variant="curve" />
          </>
        )}

        {/* ── Consistent info region: Key Features → Specifications → ─────
             Dimensions → Installation → What's Included ─────────────── */}
        <Reveal>
          <ProductInfoSections
            keyFeatures={effectiveKeyFeatures}
            specs={effectiveSpecs}
            dimensions={product.dimensions}
            installation={product.installation}
            whatsIncluded={meta?.whatsIncluded ?? product.whatsIncluded}
            docs={meta?.docs}
          />
        </Reveal>

        {/* ── Reviews ─────────────────────────────────── */}
        <ProductReviews
          slug={product.id}
          productName={product.name}
          productImage={heroImage}
        />

        {/* ── Related Products (dark) ─────────────────── */}
        {paddedRelated.length > 0 && (
          <>
            <SectionDivider from="ivory" to="night" variant="curve" />
            <Reveal>
              <RelatedProductsSection products={paddedRelated} title="Related Products" />
            </Reveal>
          </>
        )}

        {/* ── You May Also Like (dark) ────────────────── */}
        {alsoLike.length > 0 && (
          <Reveal>
            <RelatedProductsSection products={alsoLike} title="You May Also Like" showViewAll={false} />
          </Reveal>
        )}
      </main>

      <Footer />
    </>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import ProductEditForm from "@/components/admin/ProductEditForm";
import DeleteProductButton from "@/components/admin/DeleteProductButton";
import { flattenCategoryTree } from "@/lib/taxonomy";
import { getAllFilterGroups } from "@/lib/filters";
import { toDateInputValue } from "@/lib/utils";

export const metadata = { title: "Edit Product, Admin" };

interface Props {
  params: Promise<{ id: string }>;
}

export default async function AdminEditProduct({ params }: Props) {
  const { id } = await params;
  const [product, categoryNodes, spaces, collections, styles, filterGroups, giftProductOptions] = await Promise.all([
    db.product.findUnique({
      where: { id },
      include: {
        categoryLinks: { select: { categoryId: true } },
        spaceLinks: { select: { spaceId: true } },
        collectionLinks: { select: { collectionId: true } },
        styleLinks: { select: { styleId: true } },
        filterLinks: { select: { filterValueId: true } },
      },
    }),
    db.categoryNode.findMany({ orderBy: [{ parentId: "asc" }, { order: "asc" }] }),
    db.space.findMany({ orderBy: { order: "asc" } }),
    db.collection.findMany({ orderBy: { order: "asc" } }),
    db.style.findMany({ orderBy: { order: "asc" } }),
    getAllFilterGroups(),
    db.product.findMany({ where: { id: { not: id } }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  if (!product) notFound();

  return (
    <div>
      <Link
        href="/admin/products"
        className="text-[11px] tracking-[0.2em] uppercase font-medium text-stone-400 hover:text-stone-900 transition-colors"
      >
        ← Products
      </Link>
      <div className="mt-5 mb-10 flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight text-stone-900">
          {product.name}
        </h1>
        {/* Check the saved result on the live page without hunting for it. */}
        <Link
          href={`/products/${product.slug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[11px] tracking-[0.2em] uppercase font-semibold text-amber-700 hover:text-stone-900 transition-colors whitespace-nowrap"
        >
          View on Site ↗
        </Link>
      </div>

      <ProductEditForm
        product={{
          id: product.id,
          slug: product.slug,
          name: product.name,
          description: product.description,
          price: Number(product.price),
          comparePrice: product.comparePrice ? Number(product.comparePrice) : null,
          stock: product.stock,
          sku: product.sku,
          image: product.image,
          gallery: product.gallery,
          isNew: product.isNew,
          bestSeller: product.bestSeller,
          isFeatured: product.isFeatured,
          isPremium: product.isPremium,
          isProfessional: product.isProfessional,
          freeShippingEligible: product.freeShippingEligible,
          giftWithPurchaseEnabled: product.giftWithPurchaseEnabled,
          giftProductId: product.giftProductId,
          earlyAccess: product.earlyAccess,
          minTier: product.minTier,
          seoTitle: product.seoTitle,
          seoDescription: product.seoDescription,
          imageAltText: product.imageAltText,
          canonicalUrl: product.canonicalUrl,
          availability: product.availability,
          shipsByDate: toDateInputValue(product.shipsByDate),
          whatsIncluded: product.whatsIncluded,
          keyFeatures: product.keyFeatures,
          specs: Array.isArray(product.specs)
            ? (product.specs as unknown as { label: string; value: string }[])
            : [],
          finishes: Array.isArray(product.finishes)
            ? (product.finishes as unknown as { name: string; color: string; image?: string; description?: string }[])
            : [],
          sizes: Array.isArray(product.sizes)
            ? (product.sizes as unknown as {
                name: string;
                price?: number;
                priceDelta?: number;
                comparePrice?: number;
                sku?: string;
                stock?: number;
                image?: string;
                description?: string;
                attrs?: { label: string; value: string }[];
              }[])
            : [],
          variantLabel: product.variantLabel,
          variantCategory: product.variantCategory,
          isCertified: product.isCertified,
          story:
            product.story && typeof product.story === "object"
              ? (product.story as unknown as {
                  title: string;
                  body: string;
                  image: string;
                  buttonLabel?: string;
                  buttonHref?: string;
                })
              : null,
          showWarrantyBadge: product.showWarrantyBadge,
          showShippingBadge: product.showShippingBadge,
          showCheckoutBadge: product.showCheckoutBadge,
          installPdfUrl: product.installPdfUrl,
          userManualUrl: product.userManualUrl,
          wiringDiagramUrl: product.wiringDiagramUrl,
          smartSetupUrl: product.smartSetupUrl,
          videoInstallUrl: product.videoInstallUrl,
          arModelUrl: product.arModelUrl,
          arPlacement: product.arPlacement,
          isOpenBox: product.isOpenBox,
          openBoxCondition: product.openBoxCondition,
          isLastCall: product.isLastCall,
          specialOfferNote: product.specialOfferNote,
          isThursdaySale: product.isThursdaySale,
          thursdaySalePercent: product.thursdaySalePercent,
          thursdaySaleOriginalPrice: product.thursdaySaleOriginalPrice ? Number(product.thursdaySaleOriginalPrice) : null,
        }}
        categoryOptions={flattenCategoryTree(categoryNodes)}
        spaceOptions={spaces}
        collectionOptions={collections}
        styleOptions={styles}
        filterGroups={filterGroups}
        giftProductOptions={giftProductOptions}
        selected={{
          categoryIds: product.categoryLinks.map((l) => l.categoryId),
          spaceIds: product.spaceLinks.map((l) => l.spaceId),
          collectionIds: product.collectionLinks.map((l) => l.collectionId),
          styleIds: product.styleLinks.map((l) => l.styleId),
          filterValueIds: product.filterLinks.map((l) => l.filterValueId),
        }}
      />

      <div className="max-w-[560px] mt-12 pt-8 border-t border-stone-200">
        <DeleteProductButton productId={product.id} />
      </div>
    </div>
  );
}

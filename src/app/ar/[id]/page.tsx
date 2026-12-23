import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ArViewer from "@/components/product/ArViewer";
import { getProductBySlugAnySource } from "@/lib/db-product";
import { getProductMeta } from "@/lib/product-meta";
import { getViewerTier } from "@/lib/loyalty";

type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = {
  title: "View in AR",
  robots: { index: false, follow: false },
};

export default async function ArPage({ params }: Props) {
  const { id } = await params;
  // Same visibility rule as the product page, so an Early Access piece stays
  // hidden from anyone below its tier even when they have this link.
  const viewerTier = await getViewerTier();
  const product = await getProductBySlugAnySource(id, viewerTier);
  if (!product) notFound();

  const meta = await getProductMeta(product.id);
  if (!meta?.arModel) notFound();

  return (
    <ArViewer
      modelUrl={meta.arModel.url}
      placement={meta.arModel.placement}
      poster={meta.image || product.image}
      name={product.name}
      productHref={`/products/${product.id}`}
    />
  );
}

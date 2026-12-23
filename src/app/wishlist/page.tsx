import type { Metadata } from "next";
import Image from "next/image";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { getProductMetaMap, type ProductMeta } from "@/lib/product-meta";
import { getVisibleProducts } from "@/lib/db-product";
import { getViewerTier } from "@/lib/loyalty";
import { toTileProduct } from "@/lib/product-tile";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ProductTile from "@/components/product/ProductTile";
import WishlistRemoveButton from "@/components/wishlist/WishlistRemoveButton";
import Eyebrow from "@/components/ui/Eyebrow";
import PillLink from "@/components/ui/PillLink";

export const metadata: Metadata = {
  title: "Saved for Later, THH Living",
  description: "Your curated collection of THH Living pieces saved for later.",
};

function Notice({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
  return (
    <div className="grid overflow-hidden rounded-[28px] bg-night text-warm-white lg:grid-cols-2">
      <div className="flex flex-col p-8 lg:p-14">
        <h2 className="font-serif text-[clamp(1.9rem,3vw,2.75rem)] font-light leading-[1.08]">{title}</h2>
        <p className="mt-4 max-w-md text-[15px] font-light leading-[1.75] text-warm-muted">{body}</p>
        <div className="mt-10 flex flex-wrap gap-3 lg:mt-auto lg:pt-10">{children}</div>
      </div>
      <div className="relative min-h-72">
        <Image src="/showroom.png" alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
      </div>
    </div>
  );
}

export default async function WishlistPage() {
  const session = await auth();
  const userId = session?.user?.id;

  const saved = userId
    ? await db.wishlistItem.findMany({
        where: { userId, product: { deletedAt: null } },
        select: { id: true, product: { select: { slug: true } } },
        orderBy: { createdAt: "desc" },
      })
    : [];

  // Tiles come from the same visible catalog and admin meta as every other
  // listing, so a saved piece shows its live price, photo and stock.
  const [metaMap, visible] = saved.length
    ? await Promise.all([getProductMetaMap(), getVisibleProducts(await getViewerTier())])
    : [{} as Record<string, ProductMeta>, []];
  const bySlug = new Map(visible.map((p) => [p.id, p]));
  const items = saved.flatMap((s) => {
    const product = bySlug.get(s.product.slug);
    return product ? [{ wishlistItemId: s.id, tile: toTileProduct(product, metaMap[product.id]) }] : [];
  });

  return (
    <>
      <Header />
      <main className="min-h-screen bg-ivory text-ink">
        <section className="px-3 pb-20 pt-32 sm:px-4 lg:pb-28 lg:pt-37">
          <div className="mx-auto max-w-400">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-6 px-2 lg:mb-10 lg:px-6">
              <div>
                <Eyebrow tone="light">Wishlist</Eyebrow>
                <h1 className="mt-6 font-serif text-[clamp(2.4rem,5vw,4.5rem)] font-light leading-[1.02] tracking-[-0.02em]">
                  Saved <em className="text-gold-ink">for later.</em>
                </h1>
              </div>
              {items.length > 0 && (
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ink-muted">
                  {items.length} {items.length === 1 ? "piece" : "pieces"}
                </p>
              )}
            </div>

            {!userId ? (
              <Notice
                title="Sign in to see your saved pieces."
                body="Your wishlist follows your account, so anything you save is here on every device, ready when you are."
              >
                <PillLink href="/login?callbackUrl=/wishlist">Sign in</PillLink>
                <PillLink href="/register" variant="outline-light">
                  Create an account
                </PillLink>
              </Notice>
            ) : items.length === 0 ? (
              <Notice
                title="Nothing saved yet."
                body="Tap Save on any product to keep it here while you plan. Your list is a handy brief to share with our specialists, too."
              >
                <PillLink href="/collections">Explore the collection</PillLink>
              </Notice>
            ) : (
              <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {items.map(({ wishlistItemId, tile }) => (
                  <li key={wishlistItemId}>
                    <ProductTile
                      product={tile}
                      action={<WishlistRemoveButton wishlistItemId={wishlistItemId} name={tile.name} />}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

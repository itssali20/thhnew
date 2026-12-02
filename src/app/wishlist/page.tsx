import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import WishlistItemActions from "@/components/wishlist/WishlistItemActions";

export const metadata: Metadata = {
  title: "Saved for Later, THH Living",
  description: "Your curated collection of THH Living pieces saved for later.",
};

export default async function WishlistPage() {
  const session = await auth();

  // Excludes a soft-deleted product, it would otherwise keep showing here
  // with a link to a product page that now 404s.
  const items = session?.user?.id
    ? await db.wishlistItem.findMany({
        where: { userId: session.user.id, product: { deletedAt: null } },
        include: { product: true },
        orderBy: { createdAt: "desc" },
      })
    : [];

  return (
    <>
      <Header />
      <main className="bg-night pt-27.5 lg:pt-30 text-warm-white min-h-screen">
        <section className="px-6 lg:px-14 pt-14 lg:pt-16 pb-24">
          <div className="max-w-[1440px] mx-auto">
            {/* Heading */}
            <div className="mb-10 lg:mb-12">
              <p className="text-[11px] tracking-[0.22em] uppercase font-light text-gold-soft mb-5">
                Your Workspace
              </p>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-7">
                <h1 className="font-serif text-4xl sm:text-5xl lg:text-[58px] font-light leading-[1.08] tracking-tight">
                  Saved for Later
                </h1>
                <p className="text-[11px] tracking-[0.24em] uppercase font-light text-warm-muted pb-1">
                  Items ({items.length})
                </p>
              </div>
              <div className="h-px bg-hairline" />
            </div>

            {/* Not signed in */}
            {!session?.user && (
              <div className="border border-hairline bg-night-soft p-10 text-center">
                <p className="font-serif italic text-xl text-warm-muted mb-7">
                  Sign in to view your saved pieces.
                </p>
                <Link
                  href="/login?callbackUrl=/wishlist"
                  className="inline-block bg-warm-white text-night text-[11px] tracking-[0.24em] uppercase font-medium px-10 py-4 hover:bg-gold-soft transition-colors"
                >
                  Sign In
                </Link>
              </div>
            )}

            {/* Empty */}
            {session?.user && items.length === 0 && (
              <div className="border border-hairline bg-night-soft p-10 text-center">
                <p className="font-serif italic text-xl text-warm-muted mb-7">
                  Your wishlist is empty.
                </p>
                <Link
                  href="/collections"
                  className="inline-block border border-warm-white/30 text-warm-white text-[11px] tracking-[0.24em] uppercase font-light px-8 py-4 hover:bg-warm-white hover:text-night transition-all"
                >
                  Explore Collection
                </Link>
              </div>
            )}

            {/* Grid */}
            {items.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-14">
                {items.map((item) => (
                  <article key={item.id}>
                    <Link
                      href={`/products/${item.product.slug}`}
                      className="group block relative w-full aspect-[3/4] bg-night-card overflow-hidden mb-5"
                    >
                      <Image
                        src={item.product.image}
                        alt={item.product.name}
                        fill
                        className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105"
                        sizes="(max-width: 768px) 100vw, 33vw"
                      />
                    </Link>
                    <h3 className="font-serif text-[20px] lg:text-[22px] font-light text-warm-white leading-snug mb-1.5">
                      {item.product.name}
                    </h3>
                    <p className="text-[11px] tracking-[0.22em] uppercase font-light text-warm-muted mb-3">
                      {item.product.material}
                    </p>
                    <p className="text-[14px] font-light text-gold-soft mb-5">
                      {formatPrice(Number(item.product.price))}
                    </p>
                    <WishlistItemActions
                      wishlistItemId={item.id}
                      slug={item.product.slug}
                    />
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

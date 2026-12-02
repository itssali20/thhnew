import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { auth } from "@/auth";
import { getCartLines, getGuestCartLines, cartTotals } from "@/lib/cart";
import { readGuestCart } from "@/lib/guest-cart";
import { formatPrice } from "@/lib/utils";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import CartItemControls from "@/components/cart/CartItemControls";
import { shippingLabel } from "@/lib/pricing";
import GiftWithPurchaseBanner from "@/components/cart/GiftWithPurchaseBanner";
import { getActiveShippingMessage } from "@/lib/shipping-message";
import { getActiveGifts } from "@/lib/gift-with-purchase";

export const metadata: Metadata = {
  title: "Your Cart, THH Living",
  description: "Review your selection of architectural lighting from THH Living.",
};

export default async function CartPage() {
  const session = await auth();
  const userId = session?.user?.id;

  const lines = userId
    ? await getCartLines(userId)
    : await getGuestCartLines(await readGuestCart());

  const totals = cartTotals(lines);
  const shippingMessage = await getActiveShippingMessage();
  const gifts = await getActiveGifts(lines.map((l) => l.productId));

  return (
    <>
      <Header />
      <main className="bg-ivory pt-27.5 lg:pt-30 text-ink min-h-screen">
        <section className="px-6 lg:px-14 pt-16 pb-24">
          <div className="max-w-300 mx-auto">
            {/* Heading */}
            <div className="mb-12">
              <h1 className="font-serif text-5xl lg:text-[56px] font-normal leading-tight mb-5">
                Your Selections
              </h1>
              <div className="w-20 h-px bg-gold-ink mb-7" />
              <p className="text-[16px] lg:text-[17px] font-normal text-ink-muted leading-[1.8] max-w-xl">
                A curated collection of exceptional lighting chosen to elevate
                your space.
              </p>
            </div>

            {/* Guest sign-in nudge */}
            {!userId && lines.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border border-line-light bg-white rounded-xl px-5 py-4 mb-8 text-[13px] font-normal text-ink-muted">
                <span>Have an account?</span>
                <Link
                  href="/login?callbackUrl=/cart"
                  className="text-gold-ink hover:text-ink transition-colors underline underline-offset-2"
                >
                  Sign in
                </Link>
                <span>to save your bag, view order history, and earn loyalty points.</span>
              </div>
            )}

            {/* Empty */}
            {lines.length === 0 && (
              <div className="border border-line-light bg-white rounded-2xl p-14 text-center">
                <span className="inline-flex h-16 w-16 items-center justify-center rounded-full border border-line-light text-gold-ink mb-6">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" /><line x1="3" y1="6" x2="21" y2="6" /><path d="M16 10a4 4 0 0 1-8 0" /></svg>
                </span>
                <p className="font-serif italic text-2xl text-ink-muted mb-7">
                  Your bag is empty.
                </p>
                <Link
                  href="/collections"
                  className="inline-block bg-ink text-ivory text-[11px] tracking-[0.24em] uppercase font-semibold px-10 py-4 rounded-lg hover:bg-gold-ink transition-colors"
                >
                  Explore Collections
                </Link>
              </div>
            )}

            {/* Cart with items */}
            {lines.length > 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-10 xl:gap-14 items-start">
                {/* Items */}
                <div>
                  {lines.map((line, i) => (
                    <div key={line.id}>
                      <div className="flex gap-6 sm:gap-8 py-8">
                        <div className="relative shrink-0 w-35 sm:w-45 aspect-square overflow-hidden bg-ivory-soft rounded-xl">
                          <Image
                            src={line.image}
                            alt={line.name}
                            fill
                            className="object-cover"
                            sizes="180px"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-start gap-4">
                            <div>
                              <Link
                                href={`/products/${line.slug}`}
                                className="font-serif text-xl sm:text-[22px] font-normal text-ink leading-tight hover:text-gold-ink transition-colors"
                              >
                                {line.name}
                              </Link>
                              <p className="text-[11px] tracking-[0.22em] uppercase font-medium text-ink-dim mt-2">
                                {line.finish ? `${line.finish} · ` : ""}
                                {line.material}
                              </p>
                            </div>
                            <p className="text-[14px] font-medium text-gold-ink shrink-0">
                              {formatPrice(line.lineTotal)}
                            </p>
                          </div>

                          <CartItemControls id={line.id} quantity={line.quantity} />
                        </div>
                      </div>
                      {i < lines.length - 1 && <div className="h-px bg-line-light" />}
                    </div>
                  ))}
                </div>

                {/* Order summary */}
                <aside className="lg:sticky lg:top-28 border border-line-light bg-white rounded-2xl p-6 lg:p-8 shadow-[0_10px_40px_rgba(40,30,15,0.08)]">
                  <h2 className="text-[11px] tracking-[0.24em] uppercase font-semibold text-ink mb-5">
                    Order Summary
                  </h2>
                  <div className="h-px bg-line-light mb-5" />

                  <GiftWithPurchaseBanner gifts={gifts} />

                  <div className="h-px bg-line-light mb-5" />

                  <div className="space-y-4 mb-5">
                    <Row label="Subtotal" value={formatPrice(totals.subtotal)} />
                    <Row
                      label="Shipping"
                      value={shippingLabel(totals.shipping)}
                      highlight={totals.shipping === 0}
                    />
                    <Row label="Estimated Tax" value={formatPrice(totals.tax)} muted />
                  </div>
                  <div className="h-px bg-line-light mb-5" />
                  <div className="flex justify-between items-baseline mb-7">
                    <span className="text-[14px] font-medium text-ink">Total</span>
                    <span className="text-[18px] font-medium text-gold-ink">
                      {formatPrice(totals.total)}
                    </span>
                  </div>
                  <Link
                    href="/checkout"
                    className="block w-full bg-ink text-ivory text-[11px] tracking-[0.24em] uppercase font-semibold py-4 rounded-lg text-center hover:bg-gold-ink transition-colors duration-300"
                  >
                    Proceed to Checkout
                  </Link>
                  <p className="mt-4 flex items-center justify-center gap-2 text-[11px] font-normal text-ink-dim">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
                    Secure checkout · {shippingMessage}
                  </p>
                </aside>
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

function Row({
  label,
  value,
  muted,
  highlight,
}: {
  label: string;
  value: string;
  muted?: boolean;
  highlight?: boolean;
}) {
  return (
    <div className="flex justify-between">
      <span className="text-[13.5px] font-normal text-ink-muted">{label}</span>
      <span
        className={`text-[13.5px] font-medium ${
          highlight
            ? "text-gold-ink"
            : muted
            ? "text-ink-muted italic"
            : "text-ink"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

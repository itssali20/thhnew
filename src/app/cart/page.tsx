import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { auth } from "@/auth";
import { getCartLines, getGuestCartLines, cartTotals, type CartLine } from "@/lib/cart";
import { readGuestCart } from "@/lib/guest-cart";
import { formatPrice } from "@/lib/utils";
import { shippingLabel } from "@/lib/pricing";
import { getActiveShippingMessage } from "@/lib/shipping-message";
import { getActiveGifts } from "@/lib/gift-with-purchase";
import { getHomeProducts } from "@/lib/home-products";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import CartItemControls from "@/components/cart/CartItemControls";
import GiftWithPurchaseBanner from "@/components/cart/GiftWithPurchaseBanner";
import ProductTile from "@/components/product/ProductTile";
import ArrowIcon from "@/components/ui/ArrowIcon";
import Eyebrow from "@/components/ui/Eyebrow";
import PillLink from "@/components/ui/PillLink";

export const metadata: Metadata = {
  title: "Your Bag, THH Living",
  description: "Review your selection of architectural lighting from THH Living.",
};

function LockIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

function LineItem({ line }: { line: CartLine }) {
  const href = `/products/${line.slug}`;
  return (
    <li className="flex gap-4 rounded-3xl bg-white p-3 ring-1 ring-ink/6 sm:gap-6">
      <Link href={href} className="relative size-28 shrink-0 overflow-hidden rounded-2xl bg-ivory-soft sm:size-36">
        <Image src={line.image} alt={line.name} fill sizes="144px" className="object-cover" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col py-1 pr-2">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <Link href={href} className="font-serif text-[18px] leading-snug text-ink transition-colors hover:text-gold-ink sm:text-[21px]">
              {line.name}
            </Link>
            <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-dim">
              {[line.finish, line.material].filter(Boolean).join(" · ")}
            </p>
          </div>
          <p className="shrink-0 text-right text-[15px] text-ink">
            {formatPrice(line.lineTotal)}
            {line.quantity > 1 && (
              <span className="mt-1 block text-[11px] text-ink-dim">{formatPrice(line.unitPrice)} each</span>
            )}
          </p>
        </div>
        {line.freeShippingEligible && (
          <span className="mt-2 w-fit rounded-full bg-ivory-soft px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-gold-ink ring-1 ring-line-light">
            Ships free
          </span>
        )}
        <div className="mt-auto pt-3">
          <CartItemControls id={line.id} quantity={line.quantity} />
        </div>
      </div>
    </li>
  );
}

function SummaryRow({ label, value, tone }: { label: string; value: string; tone?: "muted" | "gold" }) {
  return (
    <div className="flex justify-between gap-4 text-[14px]">
      <dt className="text-ink-muted">{label}</dt>
      <dd className={tone === "gold" ? "font-medium text-gold-ink" : tone === "muted" ? "text-ink-muted" : "text-ink"}>{value}</dd>
    </div>
  );
}

export default async function CartPage() {
  const session = await auth();
  const userId = session?.user?.id;

  const lines = userId ? await getCartLines(userId) : await getGuestCartLines(await readGuestCart());
  const totals = cartTotals(lines);
  const [shippingMessage, gifts, suggestions] = await Promise.all([
    getActiveShippingMessage(),
    getActiveGifts(lines.map((l) => l.productId)),
    lines.length === 0 ? getHomeProducts(4) : Promise.resolve([]),
  ]);

  return (
    <>
      <Header />
      <main className="min-h-screen bg-ivory text-ink">
        <section className="px-3 pb-20 pt-32 sm:px-4 lg:pb-28 lg:pt-37">
          <div className="mx-auto max-w-400">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-6 px-2 lg:mb-10 lg:px-6">
              <div>
                <Eyebrow tone="light">Your bag</Eyebrow>
                <h1 className="mt-6 font-serif text-[clamp(2.4rem,5vw,4.5rem)] font-light leading-[1.02] tracking-[-0.02em]">
                  {lines.length > 0 ? (
                    <>
                      Ready when <em className="text-gold-ink">you are.</em>
                    </>
                  ) : (
                    <>
                      Your bag is <em className="text-gold-ink">empty.</em>
                    </>
                  )}
                </h1>
              </div>
              {lines.length > 0 && (
                <div className="flex items-center gap-6">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ink-muted">
                    {totals.count} {totals.count === 1 ? "piece" : "pieces"}
                  </p>
                  <Link
                    href="/collections"
                    className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-ink-muted transition-colors hover:text-ink"
                  >
                    Continue shopping <ArrowIcon size={12} />
                  </Link>
                </div>
              )}
            </div>

            {!userId && lines.length > 0 && (
              <div className="mb-3 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-white px-6 py-4 ring-1 ring-ink/6">
                <p className="text-[14px] text-ink-muted">
                  <span className="text-ink">Have an account?</span> Sign in to save your bag, track orders and earn
                  loyalty points.
                </p>
                <Link
                  href="/login?callbackUrl=/cart"
                  className="inline-flex h-10 items-center rounded-full px-5 text-[11px] font-semibold uppercase tracking-[0.16em] ring-1 ring-ink/20 transition-colors hover:bg-ink hover:text-warm-white"
                >
                  Sign in
                </Link>
              </div>
            )}

            {lines.length > 0 ? (
              <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-12">
                <ul className="space-y-3 lg:col-span-8">
                  {lines.map((line) => (
                    <LineItem key={line.id} line={line} />
                  ))}
                </ul>

                <aside aria-labelledby="summary-title" className="rounded-[28px] bg-white p-7 ring-1 ring-ink/6 lg:sticky lg:top-28 lg:col-span-4 lg:p-9">
                  <h2 id="summary-title" className="font-serif text-[26px] leading-tight">
                    Summary
                  </h2>
                  <div className="mt-6">
                    <GiftWithPurchaseBanner gifts={gifts} />
                  </div>
                  <dl className="space-y-3.5">
                    <SummaryRow label="Subtotal" value={formatPrice(totals.subtotal)} />
                    <SummaryRow label="Shipping" value={shippingLabel(totals.shipping)} tone={totals.shipping === 0 ? "gold" : undefined} />
                    <SummaryRow label="Estimated tax" value={formatPrice(totals.tax)} tone="muted" />
                  </dl>
                  <div className="my-6 h-px bg-line-light" />
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="text-[13px] font-semibold uppercase tracking-[0.16em]">Total</span>
                    <span className="font-serif text-[34px] leading-none">{formatPrice(totals.total)}</span>
                  </div>
                  <PillLink href="/checkout" variant="dark" className="mt-7 w-full justify-between">
                    Checkout
                  </PillLink>
                  <p className="mt-5 text-balance text-center text-[12px] leading-relaxed text-ink-dim">
                    <span className="mr-1.5 inline-block align-[-2px]">
                      <LockIcon />
                    </span>
                    Secure checkout · {shippingMessage}
                  </p>
                </aside>
              </div>
            ) : (
              <>
                <div className="grid overflow-hidden rounded-[28px] bg-night text-warm-white lg:grid-cols-2">
                  <div className="flex flex-col p-8 lg:p-14">
                    <h2 className="font-serif text-[clamp(1.9rem,3vw,2.75rem)] font-light leading-[1.08]">
                      Nothing in here yet, but the house is waiting.
                    </h2>
                    <p className="mt-4 max-w-md text-[15px] font-light leading-[1.75] text-warm-muted">
                      Start with the collection, or tell us about your space and a specialist will put together a
                      lighting plan for you.
                    </p>
                    <div className="mt-10 flex flex-wrap gap-3 lg:mt-auto lg:pt-10">
                      <PillLink href="/collections">Shop the collection</PillLink>
                      <PillLink href="/design" variant="outline-light">
                        Plan my lighting
                      </PillLink>
                    </div>
                  </div>
                  <div className="relative min-h-72">
                    <Image src="/enhanced-house.png" alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
                  </div>
                </div>

                {suggestions.length > 0 && (
                  <div className="mt-20 lg:mt-24">
                    <h2 className="mb-8 px-2 font-serif text-[clamp(2rem,3.6vw,3.25rem)] font-light leading-[1.04] lg:mb-10 lg:px-6">
                      Most-loved, <em className="text-gold-ink">right now.</em>
                    </h2>
                    <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                      {suggestions.map((p) => (
                        <li key={p.id}>
                          <ProductTile product={p} />
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

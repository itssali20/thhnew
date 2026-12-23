import type { Metadata } from "next";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { getCartLines, getGuestCartLines } from "@/lib/cart";
import { getAvailableStoreCredit } from "@/lib/loyalty";
import { getTradeDiscount } from "@/lib/trade";
import { readGuestCart } from "@/lib/guest-cart";
import { getActiveGifts } from "@/lib/gift-with-purchase";
import CheckoutHeader from "@/components/checkout/CheckoutHeader";
import CheckoutClient from "@/components/checkout/CheckoutClient";
import Eyebrow from "@/components/ui/Eyebrow";
import PillLink from "@/components/ui/PillLink";

export const metadata: Metadata = {
  title: "Checkout, THH Living",
  description: "Secure checkout for THH Living architectural lighting.",
};

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ canceled?: string }>;
}) {
  const session = await auth();
  const userId = session?.user?.id ?? null;

  const lines = userId
    ? await getCartLines(userId)
    : await getGuestCartLines(await readGuestCart());

  const [storeCredit, tradeDiscount, loyalty] = userId
    ? await Promise.all([
        getAvailableStoreCredit(userId),
        getTradeDiscount(userId),
        db.loyaltyAccount.findUnique({ where: { userId }, select: { tier: true } }),
      ])
    : [0, 0, null];

  const { canceled } = await searchParams;
  const gifts = await getActiveGifts(lines.map((l) => l.productId));

  return (
    <div className="flex min-h-screen flex-col bg-ivory text-ink">
      <CheckoutHeader />

      <main className="flex-1 px-3 pb-20 pt-12 sm:px-4 lg:pb-28 lg:pt-16">
        <div className="mx-auto max-w-400">
          <div className="mb-8 px-2 lg:mb-10 lg:px-6">
            <Eyebrow tone="light">Checkout</Eyebrow>
            <h1 className="mt-6 font-serif text-[clamp(2.4rem,5vw,4.5rem)] font-light leading-[1.02] tracking-[-0.02em]">
              {lines.length > 0 ? (
                <>
                  Almost <em className="text-gold-ink">yours.</em>
                </>
              ) : (
                <>
                  Your bag is <em className="text-gold-ink">empty.</em>
                </>
              )}
            </h1>
          </div>

          {canceled && lines.length > 0 && (
            <p role="status" className="mb-3 rounded-3xl bg-gold-bright/15 px-6 py-4 text-[14px] text-ink-muted ring-1 ring-gold-ink/25">
              <span className="font-medium text-ink">Payment canceled.</span> Your bag is saved, so you can review your
              details and try again whenever you&apos;re ready.
            </p>
          )}

          {lines.length === 0 ? (
            <div className="flex flex-col items-start gap-8 rounded-[28px] bg-night p-8 text-warm-white sm:flex-row sm:items-end sm:justify-between lg:p-14">
              <p className="max-w-lg font-serif text-[clamp(1.6rem,2.6vw,2.4rem)] font-light leading-[1.15]">
                There&apos;s nothing to check out yet. Find something you love first.
              </p>
              <PillLink href="/collections">Shop the collection</PillLink>
            </div>
          ) : (
            <CheckoutClient
              lines={lines}
              defaultEmail={session?.user?.email ?? undefined}
              isGuest={!userId}
              storeCredit={storeCredit}
              tradeDiscount={tradeDiscount}
              tier={loyalty?.tier ?? null}
              gifts={gifts}
            />
          )}
        </div>
      </main>
    </div>
  );
}

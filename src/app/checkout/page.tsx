import type { Metadata } from "next";
import Link from "next/link";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { getCartLines, getGuestCartLines } from "@/lib/cart";
import { getAvailableStoreCredit } from "@/lib/loyalty";
import { getTradeDiscount } from "@/lib/trade";
import { readGuestCart } from "@/lib/guest-cart";
import { getActiveGifts } from "@/lib/gift-with-purchase";
import CheckoutHeader from "@/components/checkout/CheckoutHeader";
import CheckoutClient from "@/components/checkout/CheckoutClient";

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
    <div className="min-h-screen bg-ivory flex flex-col text-ink">
      <CheckoutHeader />

      <main className="flex-1 py-12 lg:py-16 px-6 lg:px-8">
        <div className="max-w-330 mx-auto">
          {canceled && lines.length > 0 && (
            <div className="border border-gold-ink/30 bg-gold-ink/5 rounded-xl px-5 py-4 mb-8 text-[13px] font-normal text-ink-muted">
              <span className="text-gold-ink font-medium">Payment canceled.</span> Your bag is
              saved, you can review your details and try again whenever you&apos;re ready.
            </div>
          )}
          {lines.length === 0 ? (
            <div className="border border-line-light bg-white rounded-2xl p-12 text-center max-w-md mx-auto mt-10">
              <p className="font-serif italic text-xl text-ink-muted mb-7">
                Your bag is empty.
              </p>
              <Link
                href="/collections"
                className="inline-block bg-ink text-ivory text-[11px] tracking-[0.24em] uppercase font-semibold px-10 py-4 rounded-lg hover:bg-gold-ink transition-colors"
              >
                Explore Collections
              </Link>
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

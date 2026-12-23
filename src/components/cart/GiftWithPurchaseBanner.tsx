import Image from "next/image";
import { formatPrice } from "@/lib/utils";
import type { GiftWithPurchase } from "@/lib/gift-with-purchase";

/** Announces the free gift(s) a cart qualifies for, before the customer commits to checkout. */
export default function GiftWithPurchaseBanner({ gifts }: { gifts: GiftWithPurchase[] }) {
  if (gifts.length === 0) return null;

  return (
    <div className="mb-6 rounded-2xl bg-ivory-soft p-4 ring-1 ring-gold-ink/25">
      <p className="text-[11px] tracking-[0.16em] uppercase font-semibold text-gold-ink mb-3">
        Free gift{gifts.length > 1 ? "s" : ""} included
      </p>
      <div className="space-y-3">
        {gifts.map((g) => (
          <div key={g.giftProductId} className="flex items-center gap-3">
            <div className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-white">
              <Image src={g.image} alt={g.name} fill className="object-cover" sizes="48px" />
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-medium text-ink truncate">{g.name}</p>
              <p className="text-[11.5px] text-ink-muted">
                <span className="line-through">{formatPrice(g.value)}</span>{" "}
                <span className="text-gold-ink font-medium">Free</span> with your {g.triggerProductName}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

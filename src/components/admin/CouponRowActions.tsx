"use client";

import { useTransition } from "react";
import { toggleCoupon, deleteCoupon } from "@/actions/admin";

export default function CouponRowActions({
  couponId,
  active,
}: {
  couponId: string;
  active: boolean;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex items-center justify-end gap-3">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            await toggleCoupon(couponId, !active);
          })
        }
        className="text-[11px] tracking-[0.12em] uppercase font-semibold text-stone-500 hover:text-stone-900 transition-colors disabled:opacity-50"
      >
        {active ? "Disable" : "Enable"}
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (!confirm("Delete this coupon? This cannot be undone.")) return;
          startTransition(async () => {
            await deleteCoupon(couponId);
          });
        }}
        className="text-[11px] tracking-[0.12em] uppercase font-semibold text-red-500 hover:text-red-700 transition-colors disabled:opacity-50"
      >
        Delete
      </button>
    </div>
  );
}

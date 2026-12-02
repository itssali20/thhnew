"use client";

import { useState, useTransition } from "react";
import { reviewTradeApplication, grantThhCredit } from "@/actions/admin";
import { TRADE_TIERS } from "@/lib/trade-constants";

export default function TradeReviewControls({
  accountId,
  userId,
  initialStatus,
  initialTier,
  initialPublic,
}: {
  accountId: string;
  userId: string;
  initialStatus: string;
  initialTier: string | null;
  initialPublic: boolean;
}) {
  const [status, setStatus] = useState(initialStatus);
  const [tier, setTier] = useState<string>(initialTier ?? TRADE_TIERS[0].value);
  const [isPublic, setIsPublic] = useState(initialPublic);
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);

  // Grant credit
  const [credit, setCredit] = useState("");
  const [creditMsg, setCreditMsg] = useState<string | null>(null);
  const [creditPending, startCredit] = useTransition();

  function review(nextStatus: string) {
    setMsg(null);
    setStatus(nextStatus);
    startTransition(async () => {
      const res = await reviewTradeApplication(accountId, {
        status: nextStatus,
        tier: nextStatus === "APPROVED" ? tier : null,
        isPublic,
      });
      setMsg(res?.error ?? "Saved ✓");
    });
  }

  function grant() {
    const amount = Number(credit);
    if (!amount || amount <= 0) {
      setCreditMsg("Enter an amount.");
      return;
    }
    setCreditMsg(null);
    startCredit(async () => {
      const res = await grantThhCredit(userId, amount, "THH Trade credit");
      if (res?.error) setCreditMsg(res.error);
      else {
        setCreditMsg(`Granted $${amount.toFixed(2)} ✓`);
        setCredit("");
      }
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-1.5 text-[12px] text-stone-600">
          Tier
          <select
            value={tier}
            onChange={(e) => setTier(e.target.value)}
            className="rounded border border-stone-200 px-2 py-1 text-[12px] focus:border-amber-500 focus:outline-none"
          >
            {TRADE_TIERS.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}, {t.discountPercent}%
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-1.5 text-[12px] text-stone-600">
          <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} className="accent-amber-600" />
          Public
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => review("APPROVED")}
          disabled={pending}
          className="rounded bg-emerald-600 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          Approve
        </button>
        <button
          type="button"
          onClick={() => review("REJECTED")}
          disabled={pending}
          className="rounded border border-stone-200 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-stone-500 hover:bg-stone-50 disabled:opacity-50"
        >
          Reject
        </button>
        {status === "APPROVED" && (
          <button
            type="button"
            onClick={() => review("APPROVED")}
            disabled={pending}
            className="rounded border border-stone-200 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-stone-500 hover:bg-stone-50 disabled:opacity-50"
          >
            Update
          </button>
        )}
      </div>
      {msg && <p className="text-[11px] text-stone-500">{msg}</p>}

      {/* Grant THH credit */}
      <div className="flex items-center gap-2 border-t border-stone-100 pt-3">
        <span className="text-[11px] text-stone-400">THH Credit $</span>
        <input
          type="number"
          min={0}
          value={credit}
          onChange={(e) => setCredit(e.target.value)}
          placeholder="0"
          className="w-20 rounded border border-stone-200 px-2 py-1 text-[12px] focus:border-amber-500 focus:outline-none"
        />
        <button
          type="button"
          onClick={grant}
          disabled={creditPending}
          className="rounded bg-stone-900 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-white hover:bg-amber-700 disabled:opacity-50"
        >
          Grant
        </button>
      </div>
      {creditMsg && <p className="text-[11px] text-stone-500">{creditMsg}</p>}
    </div>
  );
}

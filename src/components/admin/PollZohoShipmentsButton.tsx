"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { pollAllZohoShipments } from "@/actions/admin";

/**
 * Manually runs the same shipment check the scheduled cron does, for
 * accounts whose Zoho plan doesn't include Webhooks, this is how "Processing
 * at Warehouse" orders pick up a real tracking number and flip to Shipped
 * without waiting for the next automatic poll.
 */
export default function PollZohoShipmentsButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  function run() {
    setMessage(null);
    startTransition(async () => {
      const res = await pollAllZohoShipments();
      if (!res) return;
      if (!res.ok) {
        setMessage(res.error);
        return;
      }
      setMessage(
        res.shipped > 0
          ? `Checked ${res.checked}, ${res.shipped} order${res.shipped === 1 ? "" : "s"} just shipped.`
          : `Checked ${res.checked}, nothing new from Zoho yet.`
      );
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col items-end gap-1.5">
      <button
        type="button"
        disabled={pending}
        onClick={run}
        className="bg-white border border-stone-200 text-stone-700 text-[11px] tracking-[0.15em] uppercase font-medium px-5 py-2.5 rounded-lg hover:border-amber-700 hover:text-amber-700 transition-colors disabled:opacity-50"
      >
        {pending ? "Checking Zoho…" : "Check All Pending Shipments"}
      </button>
      {message && <p className="text-[11px] text-stone-500 max-w-[280px] text-right">{message}</p>}
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  sendOrderToWarehouse,
  syncShipmentFromZoho,
  markOrderShippedManually,
  simulateCarrierDelivery,
  markOrderDeliveredManually,
  refreshOrderTracking,
} from "@/actions/admin";

const STATUS_LABEL: Record<string, string> = {
  IN_TRANSIT: "In transit",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  EXCEPTION: "Exception",
  UNKNOWN: "No scan yet",
};

const btn =
  "text-[10px] tracking-[0.12em] uppercase font-semibold px-3.5 py-1.5 rounded-full disabled:opacity-50 transition-colors";

export default function OrderFulfillmentActions({
  orderId,
  status,
  trackingNumber,
  carrier,
  deliveredAt,
  liveTrackingConfigured,
}: {
  orderId: string;
  status: string;
  trackingNumber: string | null;
  carrier: string | null;
  deliveredAt: string | null; // ISO or null
  liveTrackingConfigured: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [liveStatus, setLiveStatus] = useState<string | null>(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualCarrier, setManualCarrier] = useState("UPS");
  const [manualTracking, setManualTracking] = useState("");

  function run(fn: () => Promise<{ ok?: boolean; error?: string } | undefined>) {
    setError(null);
    setInfo(null);
    startTransition(async () => {
      const res = await fn();
      if (res?.error) return setError(res.error);
      router.refresh();
    });
  }

  function pullFromZoho() {
    setError(null);
    setInfo(null);
    startTransition(async () => {
      const res = await syncShipmentFromZoho(orderId);
      if (!res.ok) return setError(res.error);
      if (!res.shipped) return setInfo(res.message);
      router.refresh();
    });
  }

  function checkTracking() {
    setError(null);
    setLiveStatus(null);
    startTransition(async () => {
      const res = await refreshOrderTracking(orderId);
      if (!res || "error" in res) return setError(res?.error ?? "Could not check tracking.");
      setLiveStatus(STATUS_LABEL[res.status] ?? res.status);
      if (res.delivered) router.refresh();
    });
  }

  /* ── Delivered ── */
  if (deliveredAt) {
    return (
      <div className="text-[12px] text-stone-500">
        <p className="text-emerald-700 font-medium">Delivered</p>
        <p>{new Date(deliveredAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</p>
      </div>
    );
  }

  /* ── Shipped: real tracking exists ── */
  if (trackingNumber) {
    return (
      <div className="space-y-1.5">
        {error && <p className="text-[11px] text-red-600">{error}</p>}
        <p className="text-[11px] tracking-[0.1em] uppercase font-semibold text-emerald-700">Shipped</p>
        <p className="text-[12px] font-mono text-stone-600">{carrier} · {trackingNumber}</p>
        {liveStatus && <p className="text-[11px] text-indigo-600 font-medium">Carrier: {liveStatus}</p>}
        <div className="flex flex-wrap gap-2">
          {liveTrackingConfigured ? (
            <button type="button" disabled={pending} onClick={checkTracking} className={`${btn} bg-indigo-50 text-indigo-700 hover:bg-indigo-100`}>
              {pending ? "Checking…" : "Check Tracking"}
            </button>
          ) : (
            <button type="button" disabled={pending} onClick={() => run(() => simulateCarrierDelivery(orderId))} className={`${btn} bg-indigo-50 text-indigo-700 hover:bg-indigo-100`}>
              Simulate Delivery
            </button>
          )}
          <button type="button" disabled={pending} onClick={() => run(() => markOrderDeliveredManually(orderId))} className={`${btn} bg-stone-100 text-stone-600 hover:bg-stone-200`}>
            Mark Delivered
          </button>
        </div>
      </div>
    );
  }

  /* ── At the warehouse: awaiting the dispatcher's real shipment ── */
  if (status === "SENT_TO_WAREHOUSE") {
    return (
      <div className="space-y-2">
        {error && <p className="text-[11px] text-red-600">{error}</p>}
        {info && <p className="text-[11px] text-stone-500">{info}</p>}
        <p className="text-[11px] tracking-[0.1em] uppercase font-semibold text-blue-700">
          Processing at Warehouse
        </p>
        <p className="text-[11px] text-stone-400 leading-snug max-w-[210px]">
          Awaiting the dispatcher&apos;s shipment + real tracking number in Zoho.
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={pending} onClick={pullFromZoho} className={`${btn} bg-blue-50 text-blue-700 hover:bg-blue-100`}>
            {pending ? "Checking Zoho…" : "Check Zoho for Shipment"}
          </button>
          <button type="button" disabled={pending} onClick={() => setManualOpen((o) => !o)} className={`${btn} bg-stone-100 text-stone-600 hover:bg-stone-200`}>
            Enter Tracking
          </button>
        </div>

        {manualOpen && (
          <div className="flex flex-col gap-2 pt-1">
            <input
              value={manualCarrier}
              onChange={(e) => setManualCarrier(e.target.value)}
              placeholder="Carrier (e.g. UPS)"
              className="border border-stone-200 rounded-lg px-2.5 py-1.5 text-[12px] focus:outline-none focus:border-amber-700"
            />
            <input
              value={manualTracking}
              onChange={(e) => setManualTracking(e.target.value)}
              placeholder="Real tracking number"
              className="border border-stone-200 rounded-lg px-2.5 py-1.5 text-[12px] font-mono focus:outline-none focus:border-amber-700"
            />
            <button
              type="button"
              disabled={pending || !manualTracking.trim()}
              onClick={() => run(() => markOrderShippedManually(orderId, manualCarrier, manualTracking))}
              className={`${btn} bg-emerald-700 text-white hover:bg-emerald-800`}
            >
              {pending ? "Saving…" : "Mark Shipped & Notify"}
            </button>
            <p className="text-[10px] text-stone-400 leading-snug">
              Sends the shipping confirmation email with this tracking number.
            </p>
          </div>
        )}
      </div>
    );
  }

  /* ── Paid: awaiting admin review → send to warehouse ── */
  if (status === "PAID" || status === "IN_PRODUCTION") {
    return (
      <div className="space-y-1.5">
        {error && <p className="text-[11px] text-red-600">{error}</p>}
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => sendOrderToWarehouse(orderId))}
          className={`${btn} bg-amber-700 text-white hover:bg-amber-800`}
        >
          {pending ? "Sending…" : "Send to Warehouse"}
        </button>
        <p className="text-[10px] text-stone-400 leading-snug max-w-[210px]">
          Pushes the order + shipping address to Zoho for the warehouse to prepare.
          Does not ship it or notify the customer.
        </p>
      </div>
    );
  }

  return <span className="text-[12px] text-stone-300">N/A</span>;
}

import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import {
  RETURN_STATUS_META,
  RESOLUTION_LABEL,
  REASON_LABEL,
  trackingUrl,
} from "@/lib/returns";
import AdminReturnActions from "@/components/admin/AdminReturnActions";

export const metadata = { title: "Return Detail, Admin" };

const TONE: Record<string, string> = {
  amber: "bg-amber-50 text-amber-700 ring-amber-200",
  blue: "bg-blue-50 text-blue-700 ring-blue-200",
  indigo: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  purple: "bg-purple-50 text-purple-700 ring-purple-200",
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  red: "bg-red-50 text-red-500 ring-red-200",
  stone: "bg-stone-100 text-stone-500 ring-stone-200",
};

function fmt(d: Date) {
  return d.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}

export default async function AdminReturnDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ret = await db.returnRequest.findUnique({
    where: { id },
    include: {
      items: true,
      events: { orderBy: { createdAt: "desc" } },
      order: true,
    },
  });
  if (!ret) notFound();

  const meta = RETURN_STATUS_META[ret.status];

  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <Link href="/admin/returns" className="text-[12px] tracking-[0.18em] uppercase font-medium text-stone-400 hover:text-amber-700 transition-colors">
          ← All returns
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-4 mt-4">
          <h1 className="font-serif text-4xl font-light tracking-tight text-stone-900">{ret.returnNumber}</h1>
          <span className={`text-[11px] tracking-[0.14em] uppercase font-semibold px-3 py-1.5 rounded-full ring-1 ${TONE[meta.tone]}`}>
            {meta.label}
          </span>
        </div>
        <p className="text-[13px] text-stone-500 mt-2">
          Order{" "}
          <Link href={`/order/${ret.order.orderNumber}`} className="text-amber-700 hover:underline">{ret.order.orderNumber}</Link>{" "}
          · {ret.email} · opened {fmt(ret.createdAt)}
        </p>
      </div>

      {/* Actions */}
      <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm">
        <h2 className="text-[12px] tracking-[0.2em] uppercase font-semibold text-stone-500 mb-4">Workflow</h2>
        <AdminReturnActions id={ret.id} status={ret.status} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Summary */}
        <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm space-y-3">
          <h2 className="text-[12px] tracking-[0.2em] uppercase font-semibold text-stone-500 mb-2">Details</h2>
          <Row label="Reason" value={REASON_LABEL[ret.reason]} />
          {ret.reasonDetail && <Row label="Note" value={ret.reasonDetail} />}
          <Row label="Resolution" value={RESOLUTION_LABEL[ret.resolution]} />
          <Row label="Value" value={ret.refundAmount != null ? formatPrice(Number(ret.refundAmount)) : "N/A"} />
          <Row label="Customer" value={ret.order.fullName} />
        </div>

        {/* Shipping */}
        <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm space-y-3">
          <h2 className="text-[12px] tracking-[0.2em] uppercase font-semibold text-stone-500 mb-2">Return Shipping</h2>
          {ret.trackingNumber ? (
            <>
              <Row label="Carrier" value={ret.carrier} />
              <Row label="Tracking" value={ret.trackingNumber} />
              <div className="flex gap-4 pt-1">
                {ret.labelUrl && (
                  <a href={ret.labelUrl} target="_blank" rel="noopener noreferrer" className="text-[12px] tracking-[0.14em] uppercase font-semibold text-amber-700 hover:underline">
                    View label
                  </a>
                )}
                <a href={trackingUrl(ret.trackingNumber, ret.carrier)} target="_blank" rel="noopener noreferrer" className="text-[12px] tracking-[0.14em] uppercase font-semibold text-stone-500 hover:text-stone-800">
                  Track
                </a>
              </div>
            </>
          ) : (
            <p className="text-[13px] text-stone-400">No label yet, approve the return to generate a UPS label.</p>
          )}
        </div>
      </div>

      {/* Items */}
      <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm">
        <h2 className="text-[12px] tracking-[0.2em] uppercase font-semibold text-stone-500 mb-4">Items</h2>
        <div className="space-y-4">
          {ret.items.map((it) => (
            <div key={it.id} className="flex items-center gap-4">
              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-stone-100">
                <Image src={it.image} alt={it.name} fill className="object-cover" sizes="48px" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[14px] font-medium text-stone-900 truncate">{it.name}</p>
                <p className="text-[12px] text-stone-400">{it.finish ? `${it.finish} · ` : ""}Qty {it.quantity}</p>
              </div>
              <p className="text-[14px] font-semibold text-stone-900">{formatPrice(Number(it.unitPrice) * it.quantity)}</p>
            </div>
          ))}
        </div>
      </div>

      {/* History */}
      <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-sm">
        <h2 className="text-[12px] tracking-[0.2em] uppercase font-semibold text-stone-500 mb-4">History</h2>
        <ol className="space-y-4">
          {ret.events.map((e) => (
            <li key={e.id} className="flex gap-4">
              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-amber-700" />
              <div>
                <p className="text-[14px] font-medium text-stone-900">{RETURN_STATUS_META[e.status].label}</p>
                {e.note && <p className="text-[13px] text-stone-500">{e.note}</p>}
                <p className="text-[12px] text-stone-400 mt-0.5">{fmt(e.createdAt)}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="text-[13px] text-stone-400 shrink-0">{label}</span>
      <span className="text-[13px] text-stone-800 font-medium text-right">{value}</span>
    </div>
  );
}

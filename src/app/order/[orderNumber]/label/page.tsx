import type { Metadata } from "next";
import { redirect, notFound } from "next/navigation";
import { db } from "@/lib/db";
import { returnsWarehouseAddress } from "@/lib/shipping/address";
import PrintButton from "@/components/returns/PrintButton";

export const metadata: Metadata = { title: "Shipping Label, THH Living" };

function Barcode({ value }: { value: string }) {
  const bars = value.split("").flatMap((ch) => {
    const n = ch.charCodeAt(0);
    return [1, 3, 1, 2].map((base, i) => ((n >> i) & 1 ? base + 1 : base));
  });
  return (
    <div className="flex items-end gap-[2px] h-16" aria-hidden>
      {bars.map((w, i) => (
        <span key={i} className="bg-black" style={{ width: `${w}px`, height: "100%" }} />
      ))}
    </div>
  );
}

export default async function OutboundLabelPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await params;

  const order = await db.order.findUnique({ where: { orderNumber } });
  if (!order) notFound();

  if (order.outboundLabelUrl && order.outboundLabelUrl.startsWith("http")) {
    redirect(order.outboundLabelUrl);
  }
  if (!order.trackingNumber) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-10 text-center">
        <p className="text-neutral-600">This order hasn&apos;t been dispatched yet.</p>
      </div>
    );
  }

  const wh = returnsWarehouseAddress();

  return (
    <div className="min-h-screen bg-neutral-100 py-10 print:bg-white print:py-0">
      <div className="mx-auto max-w-[620px] px-4 print:px-0">
        <div className="flex items-center justify-between mb-5 print:hidden">
          <a href={`/order/${orderNumber}`} className="text-[13px] text-neutral-500 hover:text-black">← Back</a>
          <PrintButton />
        </div>

        <div className="bg-white border-2 border-black text-black font-sans">
          <div className="flex items-stretch border-b-2 border-black">
            <div className="flex-1 p-4 border-r-2 border-black">
              <p className="text-[10px] tracking-[0.2em] uppercase font-bold">UPS Ground</p>
              <p className="text-[26px] font-black leading-none mt-1">Shipment</p>
            </div>
            <div className="w-28 flex flex-col items-center justify-center">
              <span className="text-[28px] font-black tracking-tighter">UPS</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2">
            <div className="p-4 border-b-2 sm:border-b-0 sm:border-r-2 border-black">
              <p className="text-[9px] tracking-[0.2em] uppercase font-bold text-neutral-500 mb-1">From</p>
              <p className="text-[13px] font-semibold">{wh.name}</p>
              <p className="text-[13px] leading-snug">
                {wh.line1}{wh.line2 ? `, ${wh.line2}` : ""}<br />
                {wh.city}, {wh.state} {wh.postalCode}<br />
                {wh.country}
              </p>
            </div>
            <div className="p-4">
              <p className="text-[9px] tracking-[0.2em] uppercase font-bold text-neutral-500 mb-1">Ship To</p>
              <p className="text-[15px] font-bold">{order.fullName}</p>
              <p className="text-[14px] leading-snug font-medium">
                {order.line1}{order.line2 ? `, ${order.line2}` : ""}<br />
                {order.city}, {order.postalCode}<br />
                {order.country}
              </p>
            </div>
          </div>

          <div className="border-t-2 border-black px-4 py-3 flex items-center justify-between">
            <span className="text-[40px] font-black leading-none">GND</span>
            <div className="text-right">
              <p className="text-[11px] font-bold">ORDER</p>
              <p className="text-[18px] font-black">{order.orderNumber}</p>
            </div>
          </div>

          <div className="border-t-2 border-black p-4">
            <p className="text-[10px] tracking-[0.16em] uppercase font-bold text-neutral-500 mb-2">Tracking No.</p>
            <div className="flex justify-center mb-2 overflow-hidden">
              <Barcode value={order.trackingNumber} />
            </div>
            <p className="text-center text-[15px] font-mono font-bold tracking-[0.12em]">{order.trackingNumber}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

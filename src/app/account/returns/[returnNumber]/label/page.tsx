import type { Metadata } from "next";
import { redirect, notFound } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { returnsWarehouseAddress } from "@/lib/shipping/address";
import PrintButton from "@/components/returns/PrintButton";

export const metadata: Metadata = { title: "Return Label, THH Living" };

/** Render a simple barcode-like strip from a string (visual only). */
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

export default async function ReturnLabelPage({
  params,
}: {
  params: Promise<{ returnNumber: string }>;
}) {
  const { returnNumber } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect(`/login?callbackUrl=/account/returns/${returnNumber}/label`);

  const ret = await db.returnRequest.findUnique({
    where: { returnNumber },
    include: { items: true, order: true },
  });
  if (!ret) notFound();

  const owns =
    ret.userId === session.user.id ||
    (session.user.email && ret.email.toLowerCase() === session.user.email.toLowerCase()) ||
    session.user.role === "ADMIN";
  if (!owns) notFound();

  // If a real carrier label was stored (external URL), send them there.
  if (ret.labelUrl && ret.labelUrl.startsWith("http")) redirect(ret.labelUrl);

  if (!ret.trackingNumber) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-10 text-center">
        <p className="text-neutral-600">This return doesn&apos;t have a label yet. It will appear here once approved.</p>
      </div>
    );
  }

  const wh = returnsWarehouseAddress();
  const o = ret.order;

  return (
    <div className="min-h-screen bg-neutral-100 py-10 print:bg-white print:py-0">
      <div className="mx-auto max-w-[620px] px-4 print:px-0">
        <div className="flex items-center justify-between mb-5 print:hidden">
          <a href={`/account/returns/${returnNumber}`} className="text-[13px] text-neutral-500 hover:text-black">← Back</a>
          <PrintButton />
        </div>

        {/* Label */}
        <div className="bg-white border-2 border-black text-black font-sans">
          {/* Header */}
          <div className="flex items-stretch border-b-2 border-black">
            <div className="flex-1 p-4 border-r-2 border-black">
              <p className="text-[10px] tracking-[0.2em] uppercase font-bold">UPS Ground</p>
              <p className="text-[26px] font-black leading-none mt-1">Return</p>
            </div>
            <div className="w-28 flex flex-col items-center justify-center">
              <span className="text-[28px] font-black tracking-tighter">UPS</span>
              <span className="text-[9px] tracking-[0.15em]">PREPAID</span>
            </div>
          </div>

          {/* From / To */}
          <div className="grid grid-cols-1 sm:grid-cols-2">
            <div className="p-4 border-b-2 sm:border-b-0 sm:border-r-2 border-black">
              <p className="text-[9px] tracking-[0.2em] uppercase font-bold text-neutral-500 mb-1">From (Return Sender)</p>
              <p className="text-[13px] font-semibold">{o.fullName}</p>
              <p className="text-[13px] leading-snug">
                {o.line1}{o.line2 ? `, ${o.line2}` : ""}<br />
                {o.city}, {o.postalCode}<br />
                {o.country}
              </p>
            </div>
            <div className="p-4">
              <p className="text-[9px] tracking-[0.2em] uppercase font-bold text-neutral-500 mb-1">Ship To</p>
              <p className="text-[15px] font-bold">{wh.name}</p>
              <p className="text-[14px] leading-snug font-medium">
                {wh.line1}{wh.line2 ? `, ${wh.line2}` : ""}<br />
                {wh.city}, {wh.state} {wh.postalCode}<br />
                {wh.country}
              </p>
            </div>
          </div>

          {/* Service band */}
          <div className="border-t-2 border-black px-4 py-3 flex items-center justify-between">
            <span className="text-[40px] font-black leading-none">GND</span>
            <div className="text-right">
              <p className="text-[11px] font-bold">RETURN ID</p>
              <p className="text-[18px] font-black">{ret.returnNumber}</p>
            </div>
          </div>

          {/* Tracking barcode */}
          <div className="border-t-2 border-black p-4">
            <p className="text-[10px] tracking-[0.16em] uppercase font-bold text-neutral-500 mb-2">Tracking No.</p>
            <div className="flex justify-center mb-2 overflow-hidden">
              <Barcode value={ret.trackingNumber} />
            </div>
            <p className="text-center text-[15px] font-mono font-bold tracking-[0.12em]">{ret.trackingNumber}</p>
          </div>

          {/* Contents */}
          <div className="border-t-2 border-black px-4 py-3">
            <p className="text-[10px] tracking-[0.16em] uppercase font-bold text-neutral-500 mb-1">Contents</p>
            <p className="text-[12px] leading-snug">
              {ret.items.map((i) => `${i.name} ×${i.quantity}`).join(" · ")}
            </p>
          </div>
        </div>

        <p className="mt-5 text-[12px] text-neutral-500 leading-relaxed print:hidden">
          Print at 100% scale, tape it securely over any old labels, and drop the package at any UPS location.
          Keep your tracking number to follow the return.
        </p>
      </div>
    </div>
  );
}

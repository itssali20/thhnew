import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import Logo from "@/components/ui/Logo";
import PrintButton from "@/components/returns/PrintButton";

export const metadata: Metadata = { title: "Invoice, THH Living" };

const COMPANY = {
  name: "THH Living",
  addressLine: "Miami, Florida, United States",
  email: "orders@thhliving.com",
  website: "thhliving.com",
};

function fmtDate(d: Date) {
  return d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

/** Deterministic, human-readable invoice number derived from the order, no extra DB field needed. */
function invoiceNumber(orderNumber: string, createdAt: Date) {
  const year = createdAt.getFullYear();
  return `INV-${year}-${orderNumber.replace(/^THH-/, "")}`;
}

interface Props {
  params: Promise<{ orderNumber: string }>;
}

export default async function InvoicePage({ params }: Props) {
  const { orderNumber } = await params;

  const order = await db.order.findUnique({
    where: { orderNumber },
    include: { items: true },
  });
  if (!order) notFound();
  if (order.status === "PENDING") {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-10 text-center">
        <p className="text-neutral-600">This order hasn&apos;t been confirmed yet.</p>
      </div>
    );
  }

  const paid = ["PAID", "SENT_TO_WAREHOUSE", "IN_PRODUCTION", "DISPATCHED", "DELIVERED"].includes(order.status);
  const total = Number(order.total) - Number(order.storeCreditUsed);

  return (
    <div className="min-h-screen bg-neutral-100 py-10 print:bg-white print:py-0">
      <div className="mx-auto max-w-[820px] px-4 print:px-0">
        {/* Toolbar, hidden when printing */}
        <div className="flex items-center justify-between mb-5 print:hidden">
          <a href={`/order/${orderNumber}`} className="text-[13px] text-neutral-500 hover:text-black">← Back to Order</a>
          <PrintButton />
        </div>

        {/* Invoice sheet */}
        <div className="bg-white border border-neutral-200 text-ink print:border-0">
          {/* Header */}
          <div className="flex items-start justify-between gap-8 p-10 pb-8 border-b-2 border-ink">
            <div className="flex items-center gap-4">
              <Logo variant="compact" tone="dark" />
              <div className="pt-1">
                <p className="text-[15px] font-semibold text-ink leading-tight">{COMPANY.name}</p>
                <p className="text-[12px] text-neutral-500 leading-relaxed mt-0.5">
                  {COMPANY.addressLine}
                  <br />
                  {COMPANY.email} · {COMPANY.website}
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="text-[26px] font-serif font-light tracking-wide text-ink">INVOICE</p>
              <p className="text-[13px] font-mono text-neutral-500 mt-1">{invoiceNumber(order.orderNumber, order.createdAt)}</p>
              <span
                className={`inline-block mt-3 text-[10px] tracking-[0.16em] uppercase font-semibold px-3 py-1 rounded-full ${
                  paid ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                }`}
              >
                {paid ? "Paid" : order.status}
              </span>
            </div>
          </div>

          {/* Meta grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 p-10 py-8 border-b border-neutral-200">
            <div>
              <p className="text-[10px] tracking-[0.18em] uppercase font-semibold text-neutral-400 mb-1.5">Order Number</p>
              <p className="text-[13px] font-medium text-ink">{order.orderNumber}</p>
            </div>
            <div>
              <p className="text-[10px] tracking-[0.18em] uppercase font-semibold text-neutral-400 mb-1.5">Invoice Date</p>
              <p className="text-[13px] font-medium text-ink">{fmtDate(order.createdAt)}</p>
            </div>
            <div>
              <p className="text-[10px] tracking-[0.18em] uppercase font-semibold text-neutral-400 mb-1.5">Payment Method</p>
              <p className="text-[13px] font-medium text-ink">
                {order.paymentMethod === "cod" ? "Cash on Delivery" : "Card"}
              </p>
            </div>
          </div>

          {/* Bill to / Ship to */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 p-10 py-8 border-b border-neutral-200">
            <div>
              <p className="text-[10px] tracking-[0.18em] uppercase font-semibold text-neutral-400 mb-2">Billed To</p>
              <p className="text-[13.5px] font-semibold text-ink">{order.fullName}</p>
              <p className="text-[13px] text-neutral-600 leading-relaxed mt-1">
                {order.email}
                {order.phone ? <><br />{order.phone}</> : null}
              </p>
            </div>
            <div>
              <p className="text-[10px] tracking-[0.18em] uppercase font-semibold text-neutral-400 mb-2">Shipped To</p>
              <p className="text-[13.5px] font-semibold text-ink">{order.fullName}</p>
              <p className="text-[13px] text-neutral-600 leading-relaxed mt-1">
                {order.line1}{order.line2 ? `, ${order.line2}` : ""}
                <br />
                {order.city}{order.state ? `, ${order.state}` : ""} {order.postalCode}
                <br />
                {order.country}
              </p>
            </div>
          </div>

          {/* Line items */}
          <div className="p-10 py-8">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-ink/70">
                  <th className="pb-3 text-[10px] tracking-[0.18em] uppercase font-semibold text-neutral-500">Item</th>
                  <th className="pb-3 text-[10px] tracking-[0.18em] uppercase font-semibold text-neutral-500 text-center w-20">Qty</th>
                  <th className="pb-3 text-[10px] tracking-[0.18em] uppercase font-semibold text-neutral-500 text-right w-28">Unit Price</th>
                  <th className="pb-3 text-[10px] tracking-[0.18em] uppercase font-semibold text-neutral-500 text-right w-28">Amount</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr key={item.id} className="border-b border-neutral-100">
                    <td className="py-3.5 text-[13.5px] text-ink">
                      {item.name}
                      {item.finish && <span className="text-neutral-400"> · {item.finish}</span>}
                    </td>
                    <td className="py-3.5 text-[13px] text-neutral-600 text-center">{item.quantity}</td>
                    <td className="py-3.5 text-[13px] text-neutral-600 text-right">{formatPrice(Number(item.unitPrice))}</td>
                    <td className="py-3.5 text-[13.5px] font-medium text-ink text-right">
                      {formatPrice(Number(item.unitPrice) * item.quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Totals */}
            <div className="flex justify-end mt-6">
              <div className="w-full max-w-[280px] space-y-2.5">
                <TotalRow label="Subtotal" value={formatPrice(Number(order.subtotal))} />
                {Number(order.discount) > 0 && (
                  <TotalRow
                    label={order.couponCode ? `Discount (${order.couponCode})` : "Discount"}
                    value={`−${formatPrice(Number(order.discount))}`}
                  />
                )}
                <TotalRow label="Shipping" value={Number(order.shipping) === 0 ? "Free" : formatPrice(Number(order.shipping))} />
                <TotalRow label="Tax" value={formatPrice(Number(order.tax))} />
                {Number(order.storeCreditUsed) > 0 && (
                  <TotalRow label="Store Credit Applied" value={`−${formatPrice(Number(order.storeCreditUsed))}`} />
                )}
                <div className="flex justify-between pt-3 border-t-2 border-ink">
                  <span className="text-[14px] font-semibold text-ink">Total {paid ? "Paid" : "Due"}</span>
                  <span className="text-[16px] font-bold text-ink">{formatPrice(total)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="border-t border-neutral-200 p-10 pt-6">
            <p className="text-[12.5px] text-neutral-500 leading-relaxed">
              Thank you for shopping with {COMPANY.name}. All pieces are covered by our Limited
              Warranty (coverage varies by product). For questions about this invoice, contact us at{" "}
              <span className="text-ink font-medium">{COMPANY.email}</span>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function TotalRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-[12.5px] text-neutral-500">{label}</span>
      <span className="text-[12.5px] font-medium text-ink">{value}</span>
    </div>
  );
}

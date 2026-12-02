import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { redirect, notFound } from "next/navigation";
import type { ReturnStatus } from "@prisma/client";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import {
  RETURN_STATUS_META,
  RETURN_TIMELINE,
  RESOLUTION_LABEL,
  REASON_LABEL,
  trackingUrl,
} from "@/lib/returns";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import CancelReturnButton from "@/components/returns/CancelReturnButton";

export const metadata: Metadata = { title: "Return Details, THH Living" };

const TONE: Record<string, string> = {
  amber: "text-amber-700 bg-amber-50 border-amber-200",
  blue: "text-blue-700 bg-blue-50 border-blue-200",
  indigo: "text-indigo-700 bg-indigo-50 border-indigo-200",
  purple: "text-purple-700 bg-purple-50 border-purple-200",
  emerald: "text-emerald-700 bg-emerald-50 border-emerald-200",
  red: "text-red-600 bg-red-50 border-red-200",
  stone: "text-ink-muted bg-ivory-soft border-line-light",
};

function fmt(d: Date) {
  return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}
function fmtTime(d: Date) {
  return d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export default async function ReturnDetailPage({
  params,
}: {
  params: Promise<{ returnNumber: string }>;
}) {
  const { returnNumber } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect(`/login?callbackUrl=/account/returns/${returnNumber}`);

  const ret = await db.returnRequest.findUnique({
    where: { returnNumber },
    include: {
      items: true,
      events: { orderBy: { createdAt: "desc" } },
      order: { select: { orderNumber: true, email: true, userId: true } },
    },
  });
  if (!ret) notFound();

  const owns =
    ret.userId === session.user.id ||
    (session.user.email && ret.email.toLowerCase() === session.user.email.toLowerCase());
  if (!owns) notFound();

  const meta = RETURN_STATUS_META[ret.status];
  const closed = ret.status === "REJECTED" || ret.status === "CANCELLED";
  const activeIdx = (() => {
    if (ret.status === "INSPECTING") return RETURN_TIMELINE.indexOf("RECEIVED");
    const i = RETURN_TIMELINE.indexOf(ret.status);
    return i < 0 ? 0 : i;
  })();
  const showLabel = !!ret.labelUrl && ["APPROVED", "IN_TRANSIT", "RECEIVED", "INSPECTING"].includes(ret.status);

  return (
    <>
      <Header />
      <main className="bg-ivory min-h-screen text-ink pt-27.5 lg:pt-30">
        <section className="max-w-3xl mx-auto px-6 lg:px-8 py-12 lg:py-16">
          <Link
            href="/account?tab=returns"
            className="inline-block mb-8 text-[12px] tracking-[0.18em] uppercase font-medium text-ink-muted hover:text-gold-ink transition-colors"
          >
            ← All returns
          </Link>

          <div className="flex flex-wrap items-start justify-between gap-4 mb-2">
            <div>
              <p className="text-[12px] tracking-[0.4em] uppercase font-semibold text-gold-ink mb-3">Return</p>
              <h1 className="font-serif text-4xl lg:text-[52px] font-light tracking-tight">{ret.returnNumber}</h1>
            </div>
            <span className={`mt-2 text-[11px] tracking-[0.14em] uppercase font-semibold px-3 py-1.5 rounded-full border ${TONE[meta.tone]}`}>
              {meta.label}
            </span>
          </div>
          <p className="text-[14px] text-ink-muted mb-10">
            Order{" "}
            <Link href={`/order/${ret.order.orderNumber}`} className="text-gold-ink hover:text-ink transition-colors">
              {ret.order.orderNumber}
            </Link>{" "}
            · {RESOLUTION_LABEL[ret.resolution]} · opened {fmt(ret.createdAt)}
          </p>

          {/* Timeline */}
          {!closed ? (
            <div className="bg-white border border-line-light rounded-2xl p-7 lg:p-9 mb-6 shadow-[0_4px_32px_rgba(40,30,15,0.06)] overflow-x-auto">
              <div className="relative min-w-[360px]">
                <div className="absolute top-1.75 left-0 right-0 h-px bg-line-light" />
                <div
                  className="absolute top-1.75 left-0 h-px bg-gold-ink transition-all"
                  style={{ width: `${(activeIdx / (RETURN_TIMELINE.length - 1)) * 100}%` }}
                />
                <div className="relative flex justify-between">
                  {RETURN_TIMELINE.map((s: ReturnStatus, i) => (
                    <div key={s} className="flex flex-col items-center gap-3 text-center">
                      <span className={`w-3.5 h-3.5 rounded-full border ${i <= activeIdx ? "bg-gold-ink border-gold-ink" : "bg-white border-line-light"}`} />
                      <span className={`text-[10px] tracking-[0.14em] uppercase max-w-16 leading-tight ${i <= activeIdx ? "text-ink font-medium" : "text-ink-dim"}`}>
                        {RETURN_STATUS_META[s].label.split(",")[0].trim()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className={`rounded-2xl border p-6 mb-6 ${TONE[meta.tone]}`}>
              <p className="text-[14px] font-medium">
                {ret.status === "REJECTED" ? "This return was not approved." : "This return was canceled."}
              </p>
              {ret.adminNotes && <p className="text-[13px] mt-1 opacity-90">{ret.adminNotes}</p>}
            </div>
          )}

          {/* Shipping label + tracking */}
          {showLabel && (
            <div className="bg-white border border-line-light rounded-2xl p-7 mb-6 shadow-[0_4px_32px_rgba(40,30,15,0.06)]">
              <div className="flex items-center gap-2 mb-4">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-gold-ink"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" strokeLinejoin="round" /><path d="M3 6h18M16 10a4 4 0 0 1-8 0" strokeLinecap="round" /></svg>
                <h2 className="text-[12px] tracking-[0.24em] uppercase font-semibold text-ink-muted">Prepaid {ret.carrier} Return Label</h2>
              </div>
              <p className="text-[14px] text-ink-muted leading-relaxed mb-5">
                Attach the label to your package and drop it at any {ret.carrier} location. No printer? UPS can scan the QR at the counter.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={ret.labelUrl!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-ink text-white text-[11px] tracking-[0.2em] uppercase font-semibold px-7 py-3.5 rounded-lg hover:bg-gold-ink transition-colors"
                >
                  Download Label
                </a>
                {ret.trackingNumber && (
                  <a
                    href={trackingUrl(ret.trackingNumber, ret.carrier)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 border border-line-light text-ink text-[11px] tracking-[0.2em] uppercase font-medium px-7 py-3.5 rounded-lg hover:border-gold-ink transition-colors"
                  >
                    Track Shipment
                  </a>
                )}
              </div>
              {ret.trackingNumber && (
                <p className="mt-4 text-[13px] text-ink-muted">
                  Tracking: <span className="font-mono font-medium text-ink">{ret.trackingNumber}</span>
                </p>
              )}
            </div>
          )}

          {/* Items */}
          <div className="bg-white border border-line-light rounded-2xl p-7 mb-6 shadow-[0_4px_32px_rgba(40,30,15,0.06)]">
            <h2 className="text-[12px] tracking-[0.24em] uppercase font-semibold text-ink-muted mb-5">Items</h2>
            <div className="space-y-4">
              {ret.items.map((it) => (
                <div key={it.id} className="flex items-center gap-4">
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-ivory-soft">
                    <Image src={it.image} alt={it.name} fill className="object-cover" sizes="56px" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[14px] font-medium text-ink truncate">{it.name}</p>
                    <p className="text-[12px] text-ink-muted">{it.finish ? `${it.finish} · ` : ""}Qty {it.quantity}</p>
                  </div>
                  <p className="text-[14px] text-ink font-medium shrink-0">{formatPrice(Number(it.unitPrice) * it.quantity)}</p>
                </div>
              ))}
            </div>
            <div className="border-t border-line-light mt-5 pt-4 flex items-center justify-between text-[13px]">
              <span className="text-ink-muted">Reason</span>
              <span className="text-ink font-medium">{REASON_LABEL[ret.reason]}</span>
            </div>
            {ret.reasonDetail && <p className="text-[13px] text-ink-muted mt-2 italic">“{ret.reasonDetail}”</p>}
            {ret.refundAmount != null && ret.resolution !== "REPLACEMENT" && (
              <div className="mt-2 flex items-center justify-between text-[13px]">
                <span className="text-ink-muted">Estimated {RESOLUTION_LABEL[ret.resolution].toLowerCase()}</span>
                <span className="text-gold-ink font-semibold">{formatPrice(Number(ret.refundAmount))}</span>
              </div>
            )}
          </div>

          {/* History */}
          <div className="bg-white border border-line-light rounded-2xl p-7 mb-6 shadow-[0_4px_32px_rgba(40,30,15,0.06)]">
            <h2 className="text-[12px] tracking-[0.24em] uppercase font-semibold text-ink-muted mb-5">History</h2>
            <ol className="space-y-4">
              {ret.events.map((e) => (
                <li key={e.id} className="flex gap-4">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-gold-ink" />
                  <div>
                    <p className="text-[14px] text-ink font-medium">{RETURN_STATUS_META[e.status].label}</p>
                    {e.note && <p className="text-[13px] text-ink-muted">{e.note}</p>}
                    <p className="text-[12px] text-ink-dim mt-0.5">{fmtTime(e.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {ret.status === "REQUESTED" && (
            <div className="text-center">
              <CancelReturnButton returnNumber={ret.returnNumber} />
            </div>
          )}
        </section>
      </main>
      <Footer />
    </>
  );
}

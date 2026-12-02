import type { Metadata } from "next";
import Link from "next/link";
import { auth } from "@/auth";
import { getTradeAccount } from "@/lib/trade";
import { TRADE_BENEFITS, TRADE_STATUS_LABEL, TRADE_TYPE_LABEL, TIER_LABEL } from "@/lib/trade-constants";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Reveal from "@/components/ui/Reveal";
import TradeApplyForm from "@/components/trade/TradeApplyForm";

export const metadata: Metadata = {
  title: "THH Trade, For Designers & Professionals",
  description:
    "Join the THH Trade program for trade pricing, project pricing, exclusive products and priority support, for designers, architects, builders and contractors.",
};

const statusTone: Record<string, string> = {
  PENDING: "text-amber-700 border-amber-200 bg-amber-50",
  APPROVED: "text-emerald-700 border-emerald-200 bg-emerald-50",
  REJECTED: "text-red-600 border-red-200 bg-red-50",
};

export default async function TradePage() {
  const session = await auth();
  const account = session?.user?.id ? await getTradeAccount(session.user.id) : null;

  return (
    <>
      <Header />
      <main className="bg-ivory text-ink">
        {/* Hero */}
        <section className="relative overflow-hidden pt-27.5 lg:pt-30">
          <div className="max-w-[1500px] mx-auto px-6 lg:px-12 py-16 lg:py-24">
            <Reveal variant="fade-up">
              <p className="text-[12px] tracking-[0.32em] uppercase font-semibold text-gold-ink mb-6">
                THH Trade Program
              </p>
              <h1 className="font-serif text-[clamp(2.4rem,6vw,5rem)] font-normal leading-[1.04] tracking-tight max-w-4xl text-ink">
                Built for the professionals who design outdoor living.
              </h1>
              <p className="mt-7 text-[17px] lg:text-[19px] font-normal text-ink-muted leading-[1.8] max-w-2xl">
                Trade pricing, project quoting, exclusive products and priority support, 
                for designers, architects, builders, landscape contractors and installers.
              </p>
            </Reveal>
          </div>
        </section>

        {/* Benefits */}
        <section className="max-w-[1500px] mx-auto px-6 lg:px-12 pb-16 lg:pb-24">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-px bg-line-light border border-line-light rounded-2xl overflow-hidden">
            {TRADE_BENEFITS.map((b) => (
              <div key={b.title} className="bg-white p-8 lg:p-9">
                <h3 className="text-[15px] font-medium text-gold-ink mb-3">{b.title}</h3>
                <p className="text-[14px] font-normal text-ink-muted leading-[1.7]">{b.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Status or application */}
        <section className="max-w-[820px] mx-auto px-6 lg:px-12 pb-24">
          {account ? (
            <div className="border border-line-light bg-white rounded-2xl p-8 lg:p-10 shadow-[0_4px_32px_rgba(40,30,15,0.06)]">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div>
                  <p className="text-[11px] tracking-[0.24em] uppercase font-medium text-ink-muted mb-1">
                    Your Trade Application
                  </p>
                  <h2 className="font-serif text-2xl font-normal text-ink">
                    {account.companyName}
                  </h2>
                  <p className="text-[12px] text-ink-dim mt-1">
                    {TRADE_TYPE_LABEL[account.type]}
                  </p>
                </div>
                <span className={`text-[11px] tracking-[0.16em] uppercase font-semibold px-3 py-1.5 rounded-full border ${statusTone[account.status]}`}>
                  {TRADE_STATUS_LABEL[account.status]}
                </span>
              </div>

              {account.status === "APPROVED" && (
                <p className="text-[15px] font-normal text-ink-muted leading-relaxed">
                  You&apos;re an approved{" "}
                  <span className="text-gold-ink font-medium">{account.tier ? TIER_LABEL[account.tier] : "member"}</span> your{" "}
                  <span className="text-gold-ink font-medium">{account.discountPercent}% trade discount</span>{" "}
                  is applied automatically at checkout.
                </p>
              )}
              {account.status === "PENDING" && (
                <p className="text-[15px] font-normal text-ink-muted leading-relaxed">
                  Your application is under review. We&apos;ll email you once it&apos;s approved, 
                  usually within 1 to 2 business days.
                </p>
              )}
              {account.status === "REJECTED" && (
                <p className="text-[15px] font-normal text-ink-muted leading-relaxed">
                  This application wasn&apos;t approved. You can update your details and reapply
                  from your trade dashboard.
                </p>
              )}

              <Link
                href="/account/trade"
                className="mt-7 inline-block bg-ink text-ivory text-[11px] tracking-[0.24em] uppercase font-semibold px-9 py-4 rounded-lg hover:bg-gold-ink transition-colors"
              >
                Go to Trade Dashboard
              </Link>
            </div>
          ) : (
            <>
              <div className="text-center mb-10">
                <h2 className="font-serif text-3xl lg:text-4xl font-normal tracking-tight text-ink">
                  Apply for a Trade Account
                </h2>
                <p className="mt-3 text-[15px] font-normal text-ink-muted">
                  Tell us about your practice. Approval typically takes 1 to 2 business days.
                </p>
              </div>
              <TradeApplyForm />
            </>
          )}
        </section>
      </main>
      <Footer />
    </>
  );
}

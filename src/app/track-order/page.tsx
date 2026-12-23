import type { Metadata } from "next";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import PageHero, { PageHeroCard } from "@/components/layout/PageHero";
import TrackOrderForm from "@/components/support/TrackOrderForm";
import Eyebrow from "@/components/ui/Eyebrow";
import PillLink from "@/components/ui/PillLink";
import { ORDER_STEPS } from "@/lib/order-progress";

export const metadata: Metadata = {
  title: "Track Order, THH Living",
  description: "Follow the progress of your THH Living order from our warehouse to your door.",
};

export default function TrackOrderPage() {
  return (
    <>
      <Header />
      <main>
        <PageHero
          size="compact"
          eyebrow="Client care"
          title={
            <>
              Follow your order <em>home.</em>
            </>
          }
          intro="Enter your order number and the email you used at checkout to see where your fixtures are right now."
          image="/enhancedhouse2.png"
          imageAlt="A modern home at dusk lit by linear wall sconces"
          crumbs={[{ label: "Home", href: "/" }, { label: "Track order" }]}
          aside={
            <>
              <PageHeroCard href="/shipping" eyebrow="Delivery" title="Shipping times and how we send your order" className="flex-1" />
              <PageHeroCard href="/returns" eyebrow="Returns" title="Start a return or exchange" tone="gold" className="flex-1" />
            </>
          }
        />

        <section aria-labelledby="track-title" className="bg-ivory px-3 py-20 text-ink sm:px-4 lg:py-28">
          <div className="mx-auto grid max-w-400 items-start gap-3 lg:grid-cols-12">
            <div className="rounded-[28px] bg-white p-7 ring-1 ring-ink/6 sm:p-10 lg:col-span-7 lg:p-14">
              <Eyebrow tone="light">Order lookup</Eyebrow>
              <h2 id="track-title" className="mt-6 font-serif text-[clamp(2rem,3.4vw,3.25rem)] font-light leading-[1.05]">
                Where is <em className="text-gold-ink">my order?</em>
              </h2>
              <p className="mt-4 max-w-lg text-[15px] leading-[1.75] text-ink-muted">
                Your order number starts with THH and is in your confirmation email.
              </p>
              <div className="mt-10">
                <TrackOrderForm />
              </div>
            </div>

            <div className="grid gap-3 lg:sticky lg:top-28 lg:col-span-5">
              <div className="rounded-[28px] bg-night p-8 text-warm-white lg:p-10">
                <Eyebrow>What happens next</Eyebrow>
                <ol className="mt-8 space-y-6">
                  {ORDER_STEPS.map((step, i) => (
                    <li key={step.label} className="flex gap-4">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-gold-bright/40 text-[12px] font-semibold text-gold-bright">
                        {i + 1}
                      </span>
                      <div>
                        <p className="font-serif text-[20px] font-light leading-tight">{step.label}</p>
                        <p className="mt-1 text-[14px] font-light leading-relaxed text-warm-muted">{step.detail}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="rounded-[28px] bg-gold-bright p-8 text-ink lg:p-10">
                <Eyebrow tone="ink">Can&apos;t find it?</Eyebrow>
                <p className="mt-5 font-serif text-[24px] font-light leading-[1.2]">
                  Misplaced your order number? Our concierge can find it for you in moments.
                </p>
                <PillLink href="/contact" variant="dark" className="mt-7">
                  Contact concierge
                </PillLink>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

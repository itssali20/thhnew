import Image from "next/image";
import Eyebrow from "@/components/ui/Eyebrow";
import PillLink from "@/components/ui/PillLink";
import StaggerReveal from "@/components/ui/StaggerReveal";

const TRADE_PERKS = ["Trade & project pricing", "Exclusive products", "Priority support"];

function Check() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="m5 12 5 5 9-10" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function ServicesDuo() {
  return (
    <section aria-label="Services for professionals and clients" className="bg-ivory px-3 py-24 sm:px-4 lg:py-32">
      <StaggerReveal className="mx-auto grid max-w-400 gap-3 lg:grid-cols-[1.45fr_1fr]">
        <article
          data-stagger
          className="grid overflow-hidden rounded-[28px] bg-night text-warm-white sm:grid-cols-[1.1fr_1fr]"
        >
          <div className="flex flex-col p-8 lg:p-12">
            <Eyebrow>THH Trade</Eyebrow>
            <h2 className="mt-6 font-serif text-[clamp(2rem,3.2vw,3rem)] font-light leading-[1.06]">
              Pricing and priority for professionals.
            </h2>
            <p className="mt-5 text-[15px] font-light leading-[1.75] text-warm-muted">
              For designers, architects, builders and contractors specifying lighting at scale.
            </p>
            <ul className="mt-7 space-y-3">
              {TRADE_PERKS.map((perk) => (
                <li key={perk} className="flex items-center gap-3 text-[14px]">
                  <span className="flex size-6 items-center justify-center rounded-full bg-gold-bright/15 text-gold-bright">
                    <Check />
                  </span>
                  {perk}
                </li>
              ))}
            </ul>
            <div className="mt-10 lg:mt-auto lg:pt-10">
              <PillLink href="/trade">Apply for Trade</PillLink>
            </div>
          </div>
          <div className="relative min-h-72 sm:min-h-full">
            <Image
              src="/showroom.png"
              alt="The THH Living showroom, a timber-clad room lit by wall sconces"
              fill
              sizes="(min-width: 1024px) 28vw, (min-width: 640px) 45vw, 100vw"
              className="object-cover"
            />
          </div>
        </article>

        <article
          data-stagger
          className="relative flex flex-col overflow-hidden rounded-[28px] bg-gold-bright p-8 text-ink lg:p-12"
        >
          <span aria-hidden className="pointer-events-none absolute -right-4 -top-16 font-serif text-[16rem] leading-none text-ink/8">
            &ldquo;
          </span>
          <Eyebrow tone="ink">
            Client Concierge
          </Eyebrow>
          <h2 className="mt-6 font-serif text-[clamp(2rem,3.2vw,3rem)] font-light leading-[1.06]">
            A specialist beside you, start to finish.
          </h2>
          <p className="mt-5 max-w-sm text-[15px] leading-[1.75] text-ink/75">
            Personal styling, project specification and white-glove support on every THH Living commission.
          </p>
          <div className="mt-10 flex flex-wrap gap-3 lg:mt-auto lg:pt-10">
            <PillLink href="/concierge" variant="dark">
              Meet Concierge
            </PillLink>
            <PillLink href="/contact" variant="outline-dark">
              Contact us
            </PillLink>
          </div>
        </article>
      </StaggerReveal>
    </section>
  );
}

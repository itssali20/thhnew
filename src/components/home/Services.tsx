import Image from "next/image";
import Link from "next/link";
import ArrowIcon from "@/components/ui/ArrowIcon";
import Eyebrow from "@/components/ui/Eyebrow";
import Parallax from "@/components/ui/Parallax";
import StaggerReveal from "@/components/ui/StaggerReveal";
import TextReveal from "@/components/ui/TextReveal";

const SERVICES = [
  {
    title: "Design My Space",
    body: "Upload a photo of your home and receive a complete lighting plan with products, quantities and budget.",
    href: "/design",
  },
  {
    title: "Client Concierge",
    body: "A dedicated specialist for styling, project specification and white-glove support on every order.",
    href: "/concierge",
  },
  {
    title: "THH Trade",
    body: "Trade and project pricing, exclusive products and priority support for designers, architects and builders.",
    href: "/trade",
  },
];

export default function Services() {
  return (
    <section aria-labelledby="services-title" className="bg-ivory text-ink">
      <div className="mx-auto grid max-w-360 items-center gap-14 px-5 py-28 sm:px-8 lg:grid-cols-2 lg:gap-24 lg:px-14 lg:py-40">
        <Parallax className="aspect-4/5 rounded-sm bg-ivory-soft lg:aspect-auto lg:h-[min(82svh,760px)]">
          <Image
            src="/showroom.png"
            alt="The THH Living showroom, a dark timber room lit by wall sconces and string lights"
            fill
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover"
          />
        </Parallax>

        <div>
          <Eyebrow tone="light">Services</Eyebrow>
          <TextReveal
            id="services-title"
            className="mt-6 font-serif text-[clamp(2.4rem,4.6vw,4.25rem)] font-light leading-[1.04] tracking-[-0.02em]"
          >
            Lighting, designed with you.
          </TextReveal>
          <p className="mt-7 max-w-md text-[15px] font-light leading-[1.8] text-ink-muted">
            Whether you are lighting a single entry or an entire estate, our team is here from the first idea to the
            final fixture.
          </p>

          <StaggerReveal className="mt-12 border-t border-line-light">
            {SERVICES.map((s, i) => (
              <Link
                key={s.href}
                href={s.href}
                data-stagger
                className="group grid grid-cols-[2rem_1fr_auto] items-start gap-x-5 border-b border-line-light py-7"
              >
                <span className="pt-1.5 font-serif text-[14px] italic text-gold-ink">0{i + 1}</span>
                <span>
                  <span className="block font-serif text-[clamp(1.4rem,2.2vw,1.85rem)] leading-tight transition-colors duration-300 group-hover:text-gold-ink">
                    {s.title}
                  </span>
                  <span className="mt-2 block max-w-md text-[14px] font-light leading-[1.75] text-ink-muted">{s.body}</span>
                </span>
                <span className="mt-1 flex size-11 items-center justify-center rounded-full border border-ink/15 transition-all duration-500 group-hover:-rotate-45 group-hover:border-ink group-hover:bg-ink group-hover:text-warm-white">
                  <ArrowIcon />
                </span>
              </Link>
            ))}
          </StaggerReveal>
        </div>
      </div>
    </section>
  );
}

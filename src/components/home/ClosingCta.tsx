import Link from "next/link";
import ArrowIcon from "@/components/ui/ArrowIcon";
import ScrollMarquee from "@/components/ui/ScrollMarquee";

const HELP = [
  { title: "Talk to a specialist", body: "Advice on fixtures, finishes and quantities.", href: "/contact" },
  { title: "Book Concierge", body: "Hands-on help for whole-home projects.", href: "/concierge" },
  { title: "Track your order", body: "Check the status of a recent order.", href: "/track-order" },
];

export default function ClosingCta() {
  return (
    <section aria-labelledby="closing-title" className="overflow-hidden bg-night pb-24 pt-24 text-warm-white lg:pb-32 lg:pt-32">
      <h2 id="closing-title" className="sr-only">
        Begin with light
      </h2>
      <ScrollMarquee text="Begin with light" />

      <div className="mx-auto mt-16 grid max-w-400 gap-3 px-3 sm:grid-cols-3 sm:px-4 lg:mt-20">
        {HELP.map((h) => (
          <Link
            key={h.href}
            href={h.href}
            className="group flex items-start justify-between gap-6 rounded-3xl border border-warm-white/10 p-7 transition-colors duration-500 hover:border-gold-bright/60 hover:bg-night-card lg:p-9"
          >
            <span>
              <span className="block font-serif text-[24px] font-light leading-tight">{h.title}</span>
              <span className="mt-2 block text-[14px] font-light text-warm-muted">{h.body}</span>
            </span>
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full border border-warm-white/20 transition-all duration-500 group-hover:-rotate-45 group-hover:border-gold-bright group-hover:bg-gold-bright group-hover:text-ink">
              <ArrowIcon />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

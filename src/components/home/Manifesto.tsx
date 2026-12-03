import Eyebrow from "@/components/ui/Eyebrow";
import ScrollWords from "@/components/ui/ScrollWords";
import StaggerReveal from "@/components/ui/StaggerReveal";

const STATEMENT =
  "A home is never *finished at sunset.* The right light draws its architecture out of the dark, warms the places you gather and guides every step outside. *Quietly, beautifully,* for years.";

const PILLARS = [
  {
    title: "Built for the elements",
    body: "Fixtures specified for heat, rain and coastal air, with the ratings to prove it.",
  },
  {
    title: "Curated, not catalogued",
    body: "Every piece is chosen for its finish, the quality of its light and how it sits within architecture.",
  },
  {
    title: "Guided by specialists",
    body: "From a single sconce to a full landscape plan, our team helps you light it right.",
  },
];

export default function Manifesto() {
  return (
    <section aria-label="Our approach" className="bg-night text-warm-white">
      <div className="mx-auto max-w-360 px-5 py-28 sm:px-8 lg:px-14 lg:py-44">
        <Eyebrow>Our approach</Eyebrow>
        <ScrollWords
          text={STATEMENT}
          className="mt-10 max-w-6xl font-serif text-[clamp(1.9rem,4.4vw,4.1rem)] font-light leading-[1.18] tracking-[-0.015em]"
        />

        <StaggerReveal className="mt-24 grid divide-y divide-warm-white/10 border-y border-warm-white/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0 lg:mt-32">
          {PILLARS.map((p, i) => (
            <div key={p.title} data-stagger className="py-9 sm:px-10 sm:first:pl-0 sm:last:pr-0">
              <span className="font-serif text-[15px] italic text-gold-bright">0{i + 1}</span>
              <h3 className="mt-5 text-[13px] font-semibold uppercase tracking-[0.2em]">{p.title}</h3>
              <p className="mt-3 max-w-xs text-[15px] font-light leading-[1.75] text-warm-muted">{p.body}</p>
            </div>
          ))}
        </StaggerReveal>
      </div>
    </section>
  );
}

import Eyebrow from "@/components/ui/Eyebrow";
import PillLink from "@/components/ui/PillLink";
import TextReveal from "@/components/ui/TextReveal";

export default function ClosingCta() {
  return (
    <section aria-labelledby="closing-title" className="relative isolate overflow-hidden bg-night text-warm-white">
      <div
        aria-hidden
        className="animate-glow absolute left-1/2 top-0 -z-10 h-130 w-[min(1100px,140vw)] -translate-x-1/2 -translate-y-1/3 rounded-full bg-[radial-gradient(closest-side,rgba(203,170,114,0.28),rgba(203,170,114,0.06)_55%,transparent)] blur-2xl"
      />
      <div className="mx-auto flex max-w-4xl flex-col items-center px-5 py-32 text-center sm:px-8 lg:py-44">
        <Eyebrow>Begin your project</Eyebrow>
        <TextReveal
          id="closing-title"
          className="mt-8 font-serif text-[clamp(3rem,8vw,7rem)] font-light leading-[0.98] tracking-[-0.025em]"
        >
          Begin with light.
        </TextReveal>
        <p className="mt-8 max-w-lg text-[16px] font-light leading-[1.8] text-warm-white/75">
          Speak with a lighting specialist, or explore the full collection online.
        </p>
        <div className="mt-11 flex flex-wrap justify-center gap-3">
          <PillLink href="/collections">Shop the Collection</PillLink>
          <PillLink href="/contact" variant="outline-light">
            Talk to a Specialist
          </PillLink>
        </div>
      </div>
    </section>
  );
}

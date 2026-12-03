import Image from "next/image";
import Link from "next/link";
import ArrowIcon from "@/components/ui/ArrowIcon";
import Eyebrow from "@/components/ui/Eyebrow";
import StaggerReveal from "@/components/ui/StaggerReveal";
import TextReveal from "@/components/ui/TextReveal";

export type BentoCategory = {
  id: string;
  name: string;
  href: string;
  image: string;
  subs: { name: string; href: string }[];
};

/** Desktop bento spans for the first six categories; anything beyond takes a single cell. */
const LG_SPANS = [
  "lg:col-span-2 lg:row-span-2",
  "lg:col-span-1 lg:row-span-1",
  "lg:col-span-1 lg:row-span-2",
  "lg:col-span-1 lg:row-span-1",
  "lg:col-span-2 lg:row-span-1",
  "lg:col-span-2 lg:row-span-1",
];

function Tile({ category, index, wide }: { category: BentoCategory; index: number; wide: boolean }) {
  const hero = index === 0;
  return (
    <article
      data-stagger
      className={`group relative isolate overflow-hidden rounded-3xl bg-night-card ${wide ? "col-span-2" : "col-span-1"} ${
        LG_SPANS[index] ?? "lg:col-span-1 lg:row-span-1"
      }`}
    >
      <Image
        src={category.image}
        alt=""
        fill
        sizes={hero ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, 50vw"}
        className="-z-10 object-cover transition-transform duration-[1.4s] ease-[cubic-bezier(.2,.7,.2,1)] group-hover:scale-[1.06]"
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(15,13,10,0.1)_0%,rgba(15,13,10,0)_40%,rgba(15,13,10,0.85)_100%)] transition-opacity duration-500"
      />
      <span className="absolute right-4 top-4 flex size-11 items-center justify-center rounded-full bg-warm-white/90 text-ink backdrop-blur transition-all duration-500 group-hover:rotate-0 group-hover:bg-gold-bright lg:-rotate-45">
        <ArrowIcon />
      </span>
      <div className="absolute inset-x-0 bottom-0 p-5 lg:p-7">
        <span className="font-serif text-[13px] italic text-warm-white/60">{String(index + 1).padStart(2, "0")}</span>
        <h3
          className={`mt-1 font-serif font-light leading-[1.05] text-warm-white ${
            hero ? "text-[clamp(2rem,3.6vw,3.25rem)]" : "text-[clamp(1.35rem,2vw,1.85rem)]"
          }`}
        >
          <Link href={category.href} className="after:absolute after:inset-0">
            {category.name}
          </Link>
        </h3>
        {category.subs.length > 0 && (
          <ul
            className={`relative mt-4 flex-wrap gap-1.5 lg:max-h-0 lg:overflow-hidden lg:opacity-0 lg:transition-all lg:duration-500 lg:group-focus-within:max-h-24 lg:group-focus-within:opacity-100 lg:group-hover:max-h-24 lg:group-hover:opacity-100 ${
              hero ? "flex" : "hidden lg:flex"
            }`}
          >
            {category.subs.slice(0, hero ? 5 : 3).map((s) => (
              <li key={s.href}>
                <Link
                  href={s.href}
                  className="inline-block rounded-full border border-warm-white/25 bg-night/35 px-3 py-1.5 text-[11px] text-warm-white/90 backdrop-blur-sm transition-colors hover:border-gold-bright hover:text-gold-bright"
                >
                  {s.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}

export default function CategoryBento({ categories }: { categories: BentoCategory[] }) {
  if (categories.length === 0) return null;

  return (
    <section aria-labelledby="categories-title" className="bg-night text-warm-white">
      <div className="mx-auto max-w-400 px-3 py-24 sm:px-4 lg:py-32">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-8 px-2 lg:mb-16 lg:px-6">
          <div>
            <Eyebrow>Shop by category</Eyebrow>
            <TextReveal
              id="categories-title"
              className="mt-6 max-w-3xl font-serif text-[clamp(2.4rem,5vw,4.5rem)] font-light leading-[1.02] tracking-[-0.02em]"
            >
              A light for every corner of home.
            </TextReveal>
          </div>
          <Link
            href="/collections"
            className="group inline-flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.2em] text-warm-white/80 transition-colors hover:text-gold-bright"
          >
            View all products
            <ArrowIcon className="transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>

        <StaggerReveal className="grid auto-rows-[240px] grid-cols-2 gap-3 [grid-auto-flow:dense] sm:auto-rows-[260px] lg:auto-rows-[clamp(260px,24vw,330px)] lg:grid-cols-4">
          {categories.map((c, i) => (
            <Tile
              key={c.id}
              category={c}
              index={i}
              wide={i === 0 || (i === categories.length - 1 && categories.length % 2 === 0)}
            />
          ))}
        </StaggerReveal>
      </div>
    </section>
  );
}

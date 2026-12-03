import Image from "next/image";
import Link from "next/link";
import type { NavCategory } from "@/lib/taxonomy";
import { resolveCategoryImage } from "@/lib/category-images";
import { KITCHEN_BATH_SLUG } from "@/lib/kitchen-bath";
import ArrowIcon from "@/components/ui/ArrowIcon";
import Eyebrow from "@/components/ui/Eyebrow";
import Parallax from "@/components/ui/Parallax";
import PillLink from "@/components/ui/PillLink";
import StaggerReveal from "@/components/ui/StaggerReveal";
import TextReveal from "@/components/ui/TextReveal";

const DETAIL_IMAGE = "/kitchen-bath/promo.jpg";

export default function KitchenBathCollage({ category }: { category?: NavCategory }) {
  const name = category?.name ?? "Kitchen & Bath";
  const subs = category?.children.slice(0, 5) ?? [];

  return (
    <section aria-labelledby="kb-title" className="overflow-hidden bg-ivory text-ink">
      <div className="mx-auto grid max-w-400 items-center gap-16 px-5 pb-28 sm:px-8 lg:grid-cols-12 lg:gap-10 lg:px-10 lg:pb-36">
        <div className="relative lg:col-span-7">
          <Parallax amount={6} className="relative aspect-4/5 rounded-[28px] sm:aspect-5/4 lg:aspect-auto lg:h-[min(86svh,780px)] lg:w-[86%]">
            <Image
              src={resolveCategoryImage(KITCHEN_BATH_SLUG, category?.image)}
              alt=""
              fill
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
          </Parallax>
          <Parallax
            amount={9}
            className="absolute -bottom-10 right-0 aspect-square w-[46%] rounded-3xl border-[6px] border-ivory shadow-[0_40px_80px_-40px_rgba(28,24,19,0.6)] sm:border-10 lg:bottom-14 lg:w-[38%]"
          >
            <Image src={DETAIL_IMAGE} alt="" fill sizes="(min-width: 1024px) 22vw, 46vw" className="object-cover" />
          </Parallax>
        </div>

        <div className="lg:col-span-5 lg:pl-6">
          <Eyebrow tone="light">{name}</Eyebrow>
          <TextReveal
            id="kb-title"
            className="mt-6 font-serif text-[clamp(2.4rem,4.6vw,4.4rem)] font-light leading-[1.03] tracking-[-0.02em]"
          >
            The same eye for detail, brought indoors.
          </TextReveal>
          <p className="mt-6 max-w-md text-[15px] font-light leading-[1.8] text-ink-muted">
            Faucets, sinks and shower systems in finishes chosen to sit beside the lighting you love.
          </p>

          {subs.length > 0 && (
            <StaggerReveal className="mt-10 border-t border-line-light">
              <ul>
                {subs.map((s, i) => (
                  <li key={s.id} data-stagger>
                    <Link
                      href={s.href}
                      className="group flex items-center gap-4 border-b border-line-light py-3.5 transition-colors hover:text-gold-ink"
                    >
                      <span className="w-6 font-serif text-[13px] italic text-ink-dim">0{i + 1}</span>
                      <span className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-ivory-soft">
                        <Image src={resolveCategoryImage(s.slug, null)} alt="" fill sizes="48px" className="object-cover" />
                      </span>
                      <span className="flex-1 font-serif text-[20px] leading-tight">{s.name}</span>
                      <ArrowIcon className="-translate-x-1 opacity-40 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100" />
                    </Link>
                  </li>
                ))}
              </ul>
            </StaggerReveal>
          )}

          <PillLink href="/kitchen-bath" variant="dark" className="mt-10">
            Explore {name}
          </PillLink>
        </div>
      </div>
    </section>
  );
}

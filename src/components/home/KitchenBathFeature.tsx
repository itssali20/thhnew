import Image from "next/image";
import Link from "next/link";
import type { NavCategory } from "@/lib/taxonomy";
import { resolveCategoryImage } from "@/lib/category-images";
import { KITCHEN_BATH_SLUG } from "@/lib/kitchen-bath";
import ClipReveal from "@/components/ui/ClipReveal";
import Eyebrow from "@/components/ui/Eyebrow";
import PillLink from "@/components/ui/PillLink";
import TextReveal from "@/components/ui/TextReveal";

export default function KitchenBathFeature({ category }: { category?: NavCategory }) {
  const image = resolveCategoryImage(KITCHEN_BATH_SLUG, category?.image);

  return (
    <section aria-labelledby="kb-title" className="bg-ivory">
      <ClipReveal className="h-svh max-h-250 min-h-160 text-warm-white">
        <div data-clip-media className="absolute inset-0">
          <Image src={image} alt="" fill sizes="100vw" className="object-cover" />
        </div>
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(90deg,rgba(15,13,10,0.82)_0%,rgba(15,13,10,0.45)_45%,rgba(15,13,10,0.05)_75%)]"
        />
        <div className="relative mx-auto flex h-full max-w-360 flex-col justify-end px-5 pb-14 sm:px-8 lg:justify-center lg:px-14 lg:pb-0">
          <div className="max-w-xl">
            <Eyebrow>{category?.name ?? "Kitchen & Bath"}</Eyebrow>
            <TextReveal
              id="kb-title"
              className="mt-6 font-serif text-[clamp(2.4rem,5.2vw,4.75rem)] font-light leading-[1.02] tracking-[-0.02em]"
            >
              The same eye for detail, brought indoors.
            </TextReveal>
            <p className="mt-7 text-[16px] font-light leading-[1.8] text-warm-white/80">
              Faucets, sinks and shower systems in finishes chosen to sit alongside the lighting you love.
            </p>
            {category && category.children.length > 0 && (
              <ul className="mt-8 flex flex-wrap gap-2">
                {category.children.slice(0, 6).map((c) => (
                  <li key={c.id}>
                    <Link
                      href={c.href}
                      className="inline-block rounded-full border border-warm-white/25 bg-night/25 px-4 py-2 text-[12px] tracking-[0.04em] text-warm-white/90 backdrop-blur-sm transition-colors hover:border-gold-bright hover:text-gold-bright"
                    >
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <PillLink href="/kitchen-bath" className="mt-10">
              Explore Kitchen &amp; Bath
            </PillLink>
          </div>
        </div>
      </ClipReveal>
    </section>
  );
}

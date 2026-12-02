import Image from "next/image";
import Link from "next/link";
import Reveal from "@/components/ui/Reveal";
import { getNavCategories } from "@/lib/taxonomy";
import { resolveCategoryImage } from "@/lib/category-images";

export default async function CategoryGrid() {
  const navCategories = await getNavCategories();

  // Product quantity is intentionally not shown/emphasized on the homepage,
  // just the category name and a plain "Explore Collection" call to action.
  const categories = navCategories.map((c) => ({
    name: c.name,
    href: c.href,
    image: resolveCategoryImage(c.slug, c.image),
  }));

  return (
    <section className="bg-night py-14 lg:py-20 px-6 lg:px-12">
      <div className="max-w-[1500px] mx-auto">
        <Reveal>
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-9 lg:mb-11">
            <div>
              <p className="text-[12px] tracking-[0.32em] uppercase font-semibold text-gold-soft mb-5">
                The Core Collections
              </p>
              <h2 className="font-serif text-4xl lg:text-[52px] font-light text-warm-white leading-[1.05] tracking-tight">
                Designed for Every Space
              </h2>
            </div>
            <Link
              href="/collections"
              className="link-underline text-[11px] tracking-[0.24em] uppercase font-light text-warm-muted hover:text-warm-white transition-colors w-fit"
            >
              View All Collections
            </Link>
          </div>
        </Reveal>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5 lg:gap-5">
          {categories.map((cat, i) => (
            <Reveal key={cat.name} delay={(i % 5) * 90}>
              <Link href={cat.href} className="group block">
                <div className="relative aspect-[4/5] overflow-hidden bg-night-soft">
                  <Image
                    src={cat.image}
                    alt={cat.name}
                    fill
                    className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105"
                    sizes="(max-width: 1024px) 50vw, 25vw"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-night/85 via-night/10 to-transparent transition-opacity duration-500 group-hover:from-night" />
                  <span className="absolute bottom-4 left-4 text-[11px] tracking-[0.22em] uppercase font-light text-gold-soft opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                    Explore Collection →
                  </span>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <h3 className="font-serif text-[17px] lg:text-[19px] font-light text-warm-white group-hover:text-gold-soft transition-colors duration-300">
                    {cat.name}
                  </h3>
                  <span className="text-warm-muted text-sm opacity-0 -translate-x-1.5 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-500">
                    →
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

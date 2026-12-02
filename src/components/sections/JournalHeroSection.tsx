import Image from "next/image";
import { featuredArticle } from "@/data/articles";

export default function JournalHeroSection() {
  return (
    <section className="bg-night px-6 lg:px-14 pt-16 pb-0">
      <div className="max-w-[1440px] mx-auto">
        {/* Section label */}
        <p className="text-[11px] tracking-[0.22em] uppercase font-light text-gold-soft mb-12">
          Feature Journal
        </p>

        {/* Two-column header: title left, description right */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-10 lg:gap-20 mb-12">
          <h1 className="font-serif text-[34px] sm:text-4xl lg:text-[44px] xl:text-[52px] font-light text-warm-white leading-[1.12] tracking-tight">
            {featuredArticle.title}
          </h1>
          <div className="flex items-end pb-2">
            <p className="font-serif italic text-[15px] lg:text-[17px] font-light text-warm-muted leading-[1.75]">
              {featuredArticle.excerpt}
            </p>
          </div>
        </div>

        {/* Full-width featured image */}
        <div className="relative w-full aspect-[16/8] overflow-hidden img-zoom">
          <Image
            src="/journal.png"
            alt={featuredArticle.title}
            fill
            priority
            className="object-cover"
            sizes="100vw"
          />
        </div>

        {/* Bottom divider */}
        <div className="h-px bg-hairline mt-0" />
      </div>
    </section>
  );
}

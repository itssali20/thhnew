import Image from "next/image";
import Link from "next/link";
import { ProductStory } from "@/data/products";

export default function ProductStorySection({ story }: { story: ProductStory }) {
  return (
    <section className="bg-night py-20 lg:py-28 px-6 lg:px-14">
      <div className="max-w-[1440px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-[2fr_3fr] gap-14 lg:gap-20 items-center">
          {/* Left: Editorial text */}
          <div>
            {/* Gold decorative rule */}
            <div className="w-10 h-px bg-gold-soft mb-9" />

            <h2 className="font-serif text-3xl lg:text-[42px] font-normal text-warm-white leading-[1.12] mb-7">
              {story.title}
            </h2>

            <p className="text-[16px] lg:text-[17px] font-normal text-warm-muted leading-[1.85] mb-9 max-w-md">
              {story.body}
            </p>

            <Link
              href={story.buttonHref || "/contact"}
              className="text-[12px] tracking-[0.28em] uppercase font-semibold text-gold-soft border-b border-gold-soft/40 pb-1 hover:border-gold-soft transition-colors"
            >
              {story.buttonLabel || "Contact Us"}
            </Link>
          </div>

          {/* Right: Architectural photo with offset frame */}
          <div className="relative">
            {/* Subtle background offset frame */}
            <div className="absolute inset-0 translate-x-4 translate-y-4 border border-gold-soft/30 -z-10" />
            <div className="relative aspect-[4/3] overflow-hidden img-zoom">
              <Image
                src={story.image}
                alt={story.title}
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 60vw"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

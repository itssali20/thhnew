import Image from "next/image";
import type { ProductStory } from "@/data/products";
import Eyebrow from "@/components/ui/Eyebrow";
import PillLink from "@/components/ui/PillLink";

export default function ProductStorySection({ story }: { story: ProductStory }) {
  return (
    <section aria-labelledby="product-story" className="bg-ivory px-3 pb-3 sm:px-4">
      <div className="mx-auto grid max-w-400 overflow-hidden rounded-[28px] bg-night text-warm-white lg:grid-cols-[1fr_1.35fr]">
        <div className="flex flex-col p-8 lg:p-14">
          <Eyebrow>The story</Eyebrow>
          <h2 id="product-story" className="mt-6 font-serif text-[clamp(2rem,3.4vw,3.25rem)] font-light leading-[1.06]">
            {story.title}
          </h2>
          <p className="mt-5 max-w-md text-[15px] font-light leading-[1.8] text-warm-muted lg:text-[16px]">{story.body}</p>
          <div className="mt-10 lg:mt-auto lg:pt-10">
            <PillLink href={story.buttonHref || "/contact"}>{story.buttonLabel || "Contact us"}</PillLink>
          </div>
        </div>
        <div className="relative min-h-80 lg:min-h-130">
          <Image
            src={story.image}
            alt={story.title}
            fill
            sizes="(min-width: 1024px) 58vw, 100vw"
            className="object-cover"
          />
        </div>
      </div>
    </section>
  );
}

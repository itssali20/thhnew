import Image from "next/image";
import Link from "next/link";
import Reveal from "@/components/ui/Reveal";

interface Article {
  id: number;
  category: string;
  title: string;
  excerpt: string;
  image: string;
  href: string;
}

const feature: Article = {
  id: 1,
  category: "Lighting Guide",
  title: "The Art of Layered Outdoor Lighting",
  excerpt:
    "Path, accent, and ambient light working together, the simple layering approach that turns a yard into an evening you never want to leave.",
  image: "/enhancedhouse2.png",
  href: "/journal",
};

const secondary: Article[] = [
  {
    id: 2,
    category: "Smart Living",
    title: "Set the Scene with Smart Light",
    excerpt:
      "Tunable white and RGBW systems that shift a space from bright and functional to warm and intimate, all from your phone.",
    image: "/pool.png",
    href: "/journal",
  },
  {
    id: 3,
    category: "Design Notes",
    title: "Ceiling Fans, Reimagined",
    excerpt:
      "Where airflow meets sculpture, fans designed to feel like part of the architecture, indoors and out.",
    image: "/ceiling-fans.png",
    href: "/journal",
  },
];

function Caption({ article, large = false }: { article: Article; large?: boolean }) {
  return (
    <>
      <p className="text-[11px] tracking-[0.22em] uppercase font-light text-gold-soft mb-3">
        {article.category}
      </p>
      <h3
        className={`font-serif font-light text-warm-white leading-snug mb-3 group-hover:text-gold-soft transition-colors duration-300 ${
          large ? "text-[28px] lg:text-[34px]" : "text-[22px]"
        }`}
      >
        {article.title}
      </h3>
      <p className="text-[15px] font-normal text-warm-muted leading-[1.8] max-w-md">
        {article.excerpt}
      </p>
    </>
  );
}

export default function JournalDark() {
  return (
    <section className="bg-night-soft border-y border-hairline py-14 lg:py-20 px-6 lg:px-12">
      <div className="max-w-[1500px] mx-auto">
        <Reveal>
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-9 lg:mb-11">
            <div>
              <p className="text-[12px] tracking-[0.32em] uppercase font-semibold text-gold-soft mb-5">
                The Journal
              </p>
              <h2 className="font-serif text-4xl lg:text-[52px] font-light text-warm-white leading-[1.05] tracking-tight">
                Stories &amp; Perspective
              </h2>
            </div>
            <Link
              href="/journal"
              className="link-underline text-[11px] tracking-[0.24em] uppercase font-light text-warm-muted hover:text-warm-white transition-colors w-fit"
            >
              Read the Journal
            </Link>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-8 items-start">
          {/* Feature story */}
          <Reveal>
            <Link href={feature.href} className="group block">
              <div className="relative aspect-[4/3] lg:aspect-[5/6] overflow-hidden bg-night mb-6">
                <Image
                  src={feature.image}
                  alt={feature.title}
                  fill
                  className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-night/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              </div>
              <Caption article={feature} large />
            </Link>
          </Reveal>

          {/* Two secondary stories */}
          <div className="flex flex-col gap-10 lg:gap-8">
            {secondary.map((a, i) => (
              <Reveal key={a.id} delay={(i + 1) * 130}>
                <Link href={a.href} className="group block">
                  <div className="relative aspect-[16/10] overflow-hidden bg-night mb-5">
                    <Image
                      src={a.image}
                      alt={a.title}
                      fill
                      className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105"
                      sizes="(max-width: 1024px) 100vw, 50vw"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-night/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  </div>
                  <Caption article={a} />
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

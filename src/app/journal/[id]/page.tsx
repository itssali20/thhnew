import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Reveal from "@/components/ui/Reveal";
import { articles, featuredArticle, type Article } from "@/data/articles";

const allArticles: Article[] = [featuredArticle, ...articles];

const CATEGORY_LABELS: Record<string, string> = {
  design: "Design Dialogue",
  architecture: "Architecture",
  projects: "Projects",
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function generateStaticParams() {
  return allArticles.map((a) => ({ id: a.id }));
}

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const article = allArticles.find((a) => a.id === id);
  if (!article) return {};
  return {
    title: `${article.title}, THH Living Journal`,
    description: article.excerpt,
  };
}

export default async function ArticlePage({ params }: Props) {
  const { id } = await params;
  const article = allArticles.find((a) => a.id === id);

  if (!article) notFound();

  const categoryLabel = CATEGORY_LABELS[article.category] ?? article.category;

  const related = allArticles
    .filter((a) => a.id !== article.id)
    .slice(0, 3);

  return (
    <>
      <Header />

      <main className="bg-night pt-27.5 lg:pt-30 text-warm-white">

        {/* ── Breadcrumb ── */}
        <div className="px-6 lg:px-14 py-4 border-b border-hairline">
          <div className="max-w-[1100px] mx-auto flex items-center gap-2 text-[11px] tracking-[0.24em] uppercase font-light">
            <Link href="/" className="text-warm-muted hover:text-warm-white transition-colors">
              Home
            </Link>
            <span className="text-warm-dim">/</span>
            <Link href="/journal" className="text-warm-muted hover:text-warm-white transition-colors">
              Journal
            </Link>
            <span className="text-warm-dim">/</span>
            <span className="text-warm-white truncate max-w-[200px] sm:max-w-none">
              {article.title}
            </span>
          </div>
        </div>

        {/* ── Article header ── */}
        <article>
          <header className="px-6 lg:px-14 pt-14 lg:pt-20 pb-12">
            <div className="max-w-[820px] mx-auto text-center">
              <Reveal>
                <p className="text-[12px] tracking-[0.32em] uppercase font-semibold text-gold-soft mb-7">
                  {categoryLabel}
                </p>
                <h1
                  className={`font-serif text-[34px] sm:text-5xl lg:text-[58px] font-light text-warm-white leading-[1.1] tracking-tight mb-8 ${
                    article.isItalicTitle ? "italic" : ""
                  }`}
                >
                  {article.title}
                </h1>
                <div className="flex items-center justify-center gap-4 text-[11px] tracking-[0.24em] uppercase font-light text-warm-muted">
                  <span>{formatDate(article.date)}</span>
                  <span className="w-1 h-1 rounded-full bg-gold-soft/60" />
                  <span>{article.readTime}</span>
                </div>
              </Reveal>
            </div>
          </header>

          {/* ── Hero image ── */}
          <Reveal variant="zoom" className="px-6 lg:px-14">
            <div className="relative max-w-[1200px] mx-auto aspect-[16/9] overflow-hidden">
              <Image
                src={article.image}
                alt={article.title}
                fill
                priority
                className="object-cover"
                sizes="(max-width: 1200px) 100vw, 1200px"
              />
            </div>
          </Reveal>

          {/* ── Body ── */}
          <div className="px-6 lg:px-14 py-16 lg:py-24">
            <div className="max-w-[720px] mx-auto">
              <Reveal>
                {/* Lead */}
                <p className="font-serif text-[20px] lg:text-[24px] font-light text-warm-white leading-[1.6] mb-10">
                  {article.excerpt}
                </p>

                <div className="space-y-7 text-[14px] font-light text-warm-muted leading-[2]">
                  <p>
                    At THH Living, every commission begins not with a fixture,
                    but with a question: how should this space feel after dark?
                    The answer shapes every decision that follows, the warmth of
                    the source, the angle of the throw, the precise restraint of
                    what is left in shadow.
                  </p>
                  <p>
                    Light, when handled with intention, becomes a structural
                    material. It carves volume, draws the eye, and lends weight
                    to the surfaces it grazes. We treat each room as a
                    composition in contrast, allowing the architecture to speak
                    through the interplay of luminance and dark.
                  </p>
                </div>

                {/* Pull quote */}
                <blockquote className="my-14 border-l-2 border-gold-soft pl-7 lg:pl-10">
                  <p className="font-serif italic text-[24px] lg:text-[30px] font-light text-warm-white leading-[1.4]">
                    &ldquo;We do not light a space. We allow the space to reveal
                    itself.&rdquo;
                  </p>
                </blockquote>

                <div className="space-y-7 text-[14px] font-light text-warm-muted leading-[2]">
                  <p>
                    The materials matter as much as the glow they carry. Brushed
                    brass, honed stone, hand-blown glass, each is selected for
                    how it ages, how it catches a low beam at dusk, how it earns
                    a patina over the lifetime of the building it inhabits.
                  </p>
                  <p>
                    This is the discipline behind every piece we make: a
                    conviction that the most profound designs are felt long
                    before they are noticed. The light doesn&apos;t merely
                    illuminate. It transforms.
                  </p>
                </div>

                {/* Share / back */}
                <div className="mt-14 pt-8 border-t border-hairline flex items-center justify-between">
                  <Link
                    href="/journal"
                    className="text-[11px] tracking-[0.24em] uppercase font-light text-warm-muted hover:text-warm-white transition-colors"
                  >
                    ← Back to Journal
                  </Link>
                  <div className="flex items-center gap-5 text-[11px] tracking-[0.24em] uppercase font-light text-warm-muted">
                    {["Share", "Pin", "Save"].map((s) => (
                      <button
                        key={s}
                        type="button"
                        className="hover:text-gold-soft transition-colors"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </article>

        {/* ── Related articles ── */}
        <section className="bg-night-soft border-t border-hairline py-20 lg:py-28 px-6 lg:px-14">
          <div className="max-w-[1440px] mx-auto">
            <Reveal>
              <div className="flex items-end justify-between mb-12">
                <h2 className="font-serif text-3xl lg:text-[40px] font-light text-warm-white tracking-tight">
                  Continue Reading
                </h2>
                <Link
                  href="/journal"
                  className="hidden sm:block text-[11px] tracking-[0.24em] uppercase font-light text-gold-soft border-b border-gold-soft/40 pb-0.5 hover:border-gold-soft transition-colors"
                >
                  All Stories
                </Link>
              </div>
            </Reveal>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-10">
              {related.map((a, i) => (
                <Reveal key={a.id} delay={i * 120}>
                  <Link href={`/journal/${a.id}`} className="group block">
                    <div className="relative aspect-[4/3] overflow-hidden bg-night mb-5 img-zoom">
                      <Image
                        src={a.image}
                        alt={a.title}
                        fill
                        className="object-cover"
                        sizes="(max-width: 768px) 100vw, 33vw"
                      />
                    </div>
                    <p className="text-[11px] tracking-[0.22em] uppercase font-light text-gold-soft mb-3">
                      {CATEGORY_LABELS[a.category] ?? a.category}
                    </p>
                    <h3
                      className={`font-serif text-xl lg:text-[22px] font-light text-warm-white leading-[1.3] group-hover:text-gold-soft transition-colors duration-300 ${
                        a.isItalicTitle ? "italic" : ""
                      }`}
                    >
                      {a.title}
                    </h3>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}

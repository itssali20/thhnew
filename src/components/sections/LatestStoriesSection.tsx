"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { articles, type ArticleCategory } from "@/data/articles";

type FilterTab = "all" | ArticleCategory;

const tabs: { key: FilterTab; label: string }[] = [
  { key: "all", label: "All" },
  { key: "design", label: "Design" },
  { key: "architecture", label: "Architecture" },
  { key: "projects", label: "Projects" },
];

function CategoryLabel({ category }: { category: ArticleCategory }) {
  return (
    <p className="text-[11px] tracking-[0.22em] uppercase font-light text-gold-ink mb-3">
      {category}
    </p>
  );
}

function SmallArticleCard({
  article,
  showImage = false,
}: {
  article: (typeof articles)[0];
  showImage?: boolean;
}) {
  return (
    <div>
      {showImage && (
        <div className="relative aspect-[4/3] overflow-hidden mb-5">
          <Image
            src={article.image}
            alt={article.title}
            fill
            className="object-cover"
            sizes="(max-width: 1024px) 100vw, 40vw"
          />
        </div>
      )}
      <CategoryLabel category={article.category} />
      <h3
        className={`font-serif text-lg lg:text-[21px] font-light text-ink leading-[1.3] mb-3 ${
          article.isItalicTitle ? "italic" : ""
        }`}
      >
        {article.title}
      </h3>
      <p className="text-[14px] font-normal text-ink-muted leading-[1.8]">
        {article.excerpt}
      </p>
    </div>
  );
}

function GridArticleCard({ article }: { article: (typeof articles)[0] }) {
  return (
    <div className="group">
      <div className="relative aspect-[4/3] overflow-hidden mb-5">
        <Image
          src={article.image}
          alt={article.title}
          fill
          className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
          sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
        />
      </div>
      <CategoryLabel category={article.category} />
      <h3
        className={`font-serif text-xl lg:text-[22px] font-light text-ink leading-[1.3] mb-3 ${
          article.isItalicTitle ? "italic" : ""
        }`}
      >
        {article.title}
      </h3>
      <p className="text-[14px] font-normal text-ink-muted leading-[1.8] mb-5">
        {article.excerpt}
      </p>
      <Link
        href={`/journal/${article.id}`}
        className="inline-block text-[12px] tracking-[0.22em] uppercase font-medium text-ink border-b border-ink/40 pb-0.5 hover:text-gold-ink hover:border-gold-ink transition-colors duration-300"
      >
        Read Article
      </Link>
    </div>
  );
}

export default function LatestStoriesSection() {
  const [activeTab, setActiveTab] = useState<FilterTab>("all");

  const filtered =
    activeTab === "all"
      ? articles
      : articles.filter((a) => a.category === activeTab);

  const [featuredLeft, rightTop, rightBottom, ...rest] = filtered;

  return (
    <section className="bg-ivory py-20 lg:py-28 px-6 lg:px-14">
      <div className="max-w-[1440px] mx-auto">
        {/* Header row: title left, filter tabs right */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12 border-b border-line-light pb-7">
          <h2 className="font-serif text-3xl lg:text-[38px] font-light text-ink tracking-tight">
            Latest Stories
          </h2>

          {/* Filter tabs */}
          <div className="flex items-center gap-7">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`text-[12px] tracking-[0.2em] uppercase font-medium pb-1 transition-colors duration-300 ${
                  activeTab === tab.key
                    ? "text-ink border-b border-ink/50"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Asymmetric layout for ALL or when enough articles */}
        {filtered.length === 0 ? (
          <p className="font-serif italic text-ink-muted text-lg">
            No articles in this category yet.
          </p>
        ) : filtered.length <= 2 ? (
          /* Simple 2-col grid for few articles */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-14">
            {filtered.map((a) => (
              <GridArticleCard key={a.id} article={a} />
            ))}
          </div>
        ) : (
          /* Asymmetric featured layout */
          <div className="flex flex-col lg:flex-row gap-0 lg:gap-12">
            {/* LEFT: Large featured article */}
            <div className="lg:w-[58%] group">
              <div className="relative aspect-[4/3] overflow-hidden mb-6">
                <Image
                  src={featuredLeft.image}
                  alt={featuredLeft.title}
                  fill
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  sizes="(max-width: 1024px) 100vw, 58vw"
                />
              </div>
              <CategoryLabel category={featuredLeft.category} />
              <h3
                className={`font-serif text-2xl lg:text-[28px] xl:text-[32px] font-light text-ink leading-[1.25] mb-4 ${
                  featuredLeft.isItalicTitle ? "italic" : ""
                }`}
              >
                {featuredLeft.title}
              </h3>
              <p className="text-[14px] font-normal text-ink-muted leading-[1.8] mb-7 max-w-[480px]">
                {featuredLeft.excerpt}
              </p>
              <Link
                href={`/journal/${featuredLeft.id}`}
                className="inline-block text-[12px] tracking-[0.22em] uppercase font-medium text-ink border border-ink/40 px-8 py-4 hover:bg-ink hover:text-ivory hover:border-ink transition-all duration-300"
              >
                Read Article
              </Link>
            </div>

            {/* RIGHT: Two stacked articles */}
            <div className="lg:w-[42%] flex flex-col mt-10 lg:mt-0">
              {rightTop && (
                <>
                  <SmallArticleCard article={rightTop} showImage={true} />
                  {rightBottom && <div className="h-px bg-line-light my-8" />}
                </>
              )}
              {rightBottom && (
                <SmallArticleCard article={rightBottom} showImage={false} />
              )}
            </div>
          </div>
        )}

        {/* Additional articles row (when ALL and more than 3) */}
        {activeTab === "all" && rest.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10 lg:gap-12 mt-16 pt-12 border-t border-line-light">
            {rest.map((a) => (
              <GridArticleCard key={a.id} article={a} />
            ))}
          </div>
        )}

        {/* Additional articles row for filtered views */}
        {activeTab !== "all" && filtered.length > 2 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10 lg:gap-12 mt-10 pt-10 border-t border-line-light">
            {filtered.slice(2).map((a) => (
              <GridArticleCard key={a.id} article={a} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

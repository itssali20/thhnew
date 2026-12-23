import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import ArrowIcon from "@/components/ui/ArrowIcon";

export type Crumb = { label: string; href?: string };

function Breadcrumbs({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="animate-fade-in">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-warm-white/60">
        {crumbs.map((c, i) => (
          <li key={c.label} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden className="text-warm-white/30">/</span>}
            {c.href ? (
              <Link href={c.href} className="transition-colors hover:text-gold-bright">
                {c.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-warm-white/85">
                {c.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** A linked side card for the hero's aside column, in the homepage's mini-card style. */
export function PageHeroCard({
  href,
  eyebrow,
  title,
  tone = "dark",
  className = "",
}: {
  href: string;
  eyebrow: string;
  title: string;
  tone?: "dark" | "gold" | "ivory";
  className?: string;
}) {
  const toneClass = {
    dark: "border border-warm-white/10 bg-night-card text-warm-white",
    gold: "bg-gold-bright text-ink",
    ivory: "bg-ivory text-ink",
  }[tone];
  return (
    <Link
      href={href}
      className={`group flex min-h-40 flex-col justify-between rounded-3xl p-5 transition-transform duration-500 hover:-translate-y-1 lg:p-6 ${toneClass} ${className}`}
    >
      <span className="flex items-start justify-between gap-3">
        <span className="text-[10px] font-semibold uppercase tracking-[0.24em] opacity-70">{eyebrow}</span>
        <ArrowIcon className="shrink-0 -rotate-45 transition-transform duration-500 group-hover:rotate-0" />
      </span>
      <span className="mt-8 font-serif text-[19px] leading-[1.2] lg:text-[22px]">{title}</span>
    </Link>
  );
}

/**
 * The opening card of every inner page, in the homepage hero's bento style.
 * Wrap the italic part of `title` in <em>. `aside` fills a narrower column of
 * stacked cards beside it on large screens.
 */
export default function PageHero({
  eyebrow,
  title,
  intro,
  image,
  video,
  imageAlt = "",
  crumbs,
  actions,
  aside,
  size = "default",
}: {
  eyebrow: string;
  title: ReactNode;
  intro?: ReactNode;
  image?: string;
  /** Looping muted background clip; `image` becomes its poster. */
  video?: string;
  imageAlt?: string;
  crumbs?: Crumb[];
  actions?: ReactNode;
  aside?: ReactNode;
  size?: "default" | "compact";
}) {
  const height = size === "compact" ? "min-h-96 lg:min-h-105" : "min-h-120 lg:min-h-140";
  return (
    <section className="bg-night px-3 pb-3 pt-28 text-warm-white sm:px-4 lg:pt-31">
      <div className="mx-auto grid max-w-400 grid-cols-1 gap-3 lg:grid-cols-12">
        <div
          className={`relative isolate flex flex-col overflow-hidden rounded-3xl bg-night-card p-6 sm:p-9 lg:p-12 ${height} ${
            aside ? "lg:col-span-8" : "lg:col-span-12"
          }`}
        >
          {video ? (
            <>
              <video
                src={video}
                poster={image}
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                aria-hidden
                className="absolute inset-0 -z-20 size-full object-cover"
              />
              <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-night via-night/55 to-night/15" />
              <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-r from-night/70 to-transparent" />
            </>
          ) : image ? (
            <>
              <Image
                src={image}
                alt={imageAlt}
                fill
                priority
                sizes={aside ? "(min-width: 1024px) 66vw, 100vw" : "100vw"}
                className="animate-kenburns -z-20 object-cover"
              />
              <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-night via-night/55 to-night/15" />
              <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-r from-night/70 to-transparent" />
            </>
          ) : (
            <div
              aria-hidden
              className="absolute -right-24 -top-24 -z-10 size-120 rounded-full bg-gold-bright/10 blur-3xl"
            />
          )}

          {crumbs && <Breadcrumbs crumbs={crumbs} />}

          <div className="mt-auto max-w-3xl pt-16">
            <p className="animate-rise inline-flex items-center gap-2.5 rounded-full border border-warm-white/20 bg-night/30 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.26em] text-warm-white/85 backdrop-blur-md">
              <span aria-hidden className="size-1.5 rounded-full bg-gold-bright shadow-[0_0_10px_2px_rgba(203,170,114,0.8)]" />
              {eyebrow}
            </p>
            <h1 className="animate-rise mt-6 font-serif text-[clamp(2.4rem,4.6vw,4.75rem)] font-normal leading-[0.98] tracking-[-0.025em] [animation-delay:120ms] [&_em]:text-[#ead7b1]">
              {title}
            </h1>
            {intro && (
              <div className="animate-rise mt-5 max-w-xl text-[15px] font-light leading-[1.7] text-warm-white/80 [animation-delay:240ms] lg:text-[16px]">
                {intro}
              </div>
            )}
            {actions && (
              <div className="animate-rise mt-8 flex flex-wrap gap-3 [animation-delay:360ms]">{actions}</div>
            )}
          </div>
        </div>

        {aside && <div className="hidden flex-col gap-3 lg:col-span-4 lg:flex">{aside}</div>}
      </div>
    </section>
  );
}

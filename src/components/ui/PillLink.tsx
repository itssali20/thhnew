import Link from "next/link";
import type { ReactNode } from "react";
import ArrowIcon from "./ArrowIcon";

export type PillVariant = "light" | "dark" | "outline-light" | "outline-dark";

const BASE =
  "group inline-flex h-14 items-center rounded-full text-[12px] font-semibold uppercase tracking-[0.18em] transition-colors duration-500";

const VARIANTS: Record<PillVariant, string> = {
  light: "gap-4 bg-warm-white pl-7 pr-2 text-ink hover:bg-gold-bright",
  dark: "gap-4 bg-ink pl-7 pr-2 text-warm-white hover:bg-gold-ink",
  "outline-light":
    "border border-warm-white/30 px-7 text-warm-white backdrop-blur-md hover:border-warm-white hover:bg-warm-white/10",
  "outline-dark": "border border-ink/25 px-7 text-ink hover:border-ink hover:bg-ink hover:text-warm-white",
};

const BADGE: Partial<Record<PillVariant, string>> = {
  light: "bg-ink text-warm-white",
  dark: "bg-warm-white text-ink",
};

export function pillClass(variant: PillVariant = "light", className = "") {
  return `${BASE} ${VARIANTS[variant]} ${className}`;
}

/** The circular arrow carried by filled pills; turns on hover of the parent `group`. */
export function PillArrow({ variant = "light" }: { variant?: PillVariant }) {
  const badge = BADGE[variant];
  if (!badge) return null;
  return (
    <span
      className={`flex size-10 shrink-0 items-center justify-center rounded-full transition-transform duration-500 group-hover:-rotate-45 ${badge}`}
    >
      <ArrowIcon />
    </span>
  );
}

/** Rounded call-to-action; filled variants carry a circular arrow that turns on hover. */
export default function PillLink({
  href,
  children,
  variant = "light",
  className = "",
}: {
  href: string;
  children: ReactNode;
  variant?: PillVariant;
  className?: string;
}) {
  return (
    <Link href={href} className={pillClass(variant, className)}>
      {children}
      <PillArrow variant={variant} />
    </Link>
  );
}

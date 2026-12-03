import type { ReactNode } from "react";

/** Small uppercase section label with a leading rule. `tone` follows the section background (`ink` for gold panels). */
export default function Eyebrow({
  children,
  tone = "dark",
  className = "",
}: {
  children: ReactNode;
  tone?: "dark" | "light" | "ink";
  className?: string;
}) {
  const color = { dark: "text-gold-bright", light: "text-gold-ink", ink: "text-ink" }[tone];
  const rule = { dark: "bg-gold-bright/60", light: "bg-gold-ink/50", ink: "bg-ink/40" }[tone];
  return (
    <p className={`flex items-center gap-4 text-[11px] font-semibold uppercase tracking-[0.38em] ${color} ${className}`}>
      <span aria-hidden className={`h-px w-10 ${rule}`} />
      {children}
    </p>
  );
}

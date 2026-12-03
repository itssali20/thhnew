import type { ReactNode } from "react";

/** Small uppercase section label with a leading rule. `tone` follows the section background. */
export default function Eyebrow({
  children,
  tone = "dark",
  className = "",
}: {
  children: ReactNode;
  tone?: "dark" | "light";
  className?: string;
}) {
  const color = tone === "dark" ? "text-gold-bright" : "text-gold-ink";
  const rule = tone === "dark" ? "bg-gold-bright/60" : "bg-gold-ink/50";
  return (
    <p className={`flex items-center gap-4 text-[11px] font-semibold uppercase tracking-[0.38em] ${color} ${className}`}>
      <span aria-hidden className={`h-px w-10 ${rule}`} />
      {children}
    </p>
  );
}

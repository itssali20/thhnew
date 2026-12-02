import type { ReactNode } from "react";
import Link from "next/link";
import Logo from "@/components/ui/Logo";

export default function AuthLayout({
  eyebrow,
  title,
  intro,
  children,
  footer,
  wide = false,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  children: ReactNode;
  footer: ReactNode;
  wide?: boolean;
}) {
  return (
    <main className="min-h-screen bg-night text-warm-white flex flex-col">
      {/* Top brand bar */}
      <div className="px-6 lg:px-12 py-6 border-b border-hairline">
        <Link href="/" className="inline-flex group transition-opacity duration-300 hover:opacity-80" aria-label="THH Living, home">
          <Logo variant="compact" />
        </Link>
      </div>

      {/* Centered card */}
      <div className="flex-1 flex items-center justify-center px-6 py-16">
        <div className={`w-full ${wide ? "max-w-[520px]" : "max-w-[420px]"}`}>
          <p className="text-[12px] tracking-[0.32em] uppercase font-semibold text-gold-soft mb-5">
            {eyebrow}
          </p>
          <h1 className="font-serif text-[34px] lg:text-[42px] font-light leading-tight tracking-tight mb-3">
            {title}
          </h1>
          <p className="text-[15px] font-normal text-warm-muted leading-[1.8] mb-10">
            {intro}
          </p>

          {children}

          <div className="mt-8 text-[12px] font-light text-warm-muted">{footer}</div>
        </div>
      </div>
    </main>
  );
}

export const fieldCls =
  "w-full border border-hairline bg-transparent px-4 py-3.5 text-[13px] font-light text-warm-white placeholder:text-warm-dim focus:outline-none focus:border-gold-soft transition-colors duration-200";

export const labelCls =
  "text-[11px] tracking-[0.22em] uppercase font-light text-warm-muted block mb-2";

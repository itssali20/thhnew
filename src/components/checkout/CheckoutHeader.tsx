import Link from "next/link";
import Logo from "@/components/ui/Logo";

function LockIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

export default function CheckoutHeader() {
  return (
    <header className="px-3 pt-3 sm:px-4">
      <div className="mx-auto flex max-w-400 items-center justify-between gap-4 rounded-full bg-white py-2.5 pl-5 pr-2.5 ring-1 ring-ink/6 sm:pl-8">
        <Link href="/" className="shrink-0" aria-label="THH Living, home">
          <Logo variant="compact" tone="dark" />
        </Link>

        <p className="flex items-center gap-2 text-gold-ink">
          <LockIcon />
          <span className="hidden text-[11px] font-semibold uppercase tracking-[0.22em] text-ink-muted sm:inline">
            Secure checkout
          </span>
        </p>

        <Link
          href="/cart"
          className="inline-flex h-11 items-center whitespace-nowrap rounded-full px-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink ring-1 sm:px-5 ring-ink/15 transition-colors hover:bg-ink hover:text-warm-white"
        >
          Back to bag
        </Link>
      </div>
    </header>
  );
}

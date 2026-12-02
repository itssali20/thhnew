import Link from "next/link";
import Logo from "@/components/ui/Logo";

function LockSVG() {
  return (
    <svg
      width="11"
      height="13"
      viewBox="0 0 11 13"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="text-gold-ink"
      aria-hidden="true"
    >
      <rect x="1" y="5.5" width="9" height="7" rx="0.5" />
      <path d="M3.5 5.5V3.5a2 2 0 014 0v2" />
    </svg>
  );
}

export default function CheckoutHeader() {
  return (
    <header className="bg-white border-b border-line-light">
      <div className="max-w-[1000px] mx-auto px-6 lg:px-8 py-5 flex items-center justify-between">
        {/* Brand logo */}
        <Link href="/" className="shrink-0" aria-label="THH Living, home">
          <Logo variant="compact" tone="dark" />
        </Link>

        {/* Secure checkout badge, icon-only on mobile so the row never crowds Back to Cart */}
        <div className="flex items-center gap-2">
          <LockSVG />
          <span className="hidden sm:inline text-[11px] tracking-[0.22em] uppercase font-medium text-ink-muted">
            Secure Checkout
          </span>
        </div>

        {/* Back to cart */}
        <Link
          href="/cart"
          className="text-[11px] tracking-[0.22em] uppercase font-medium text-ink-muted hover:text-ink transition-colors duration-200"
        >
          Back to Cart
        </Link>
      </div>
    </header>
  );
}

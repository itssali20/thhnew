import Image from "next/image";
import type { ReactNode } from "react";

function Icon({ children }: { children: ReactNode }) {
  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-gold-ink ring-1 ring-ink/8">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {children}
      </svg>
    </span>
  );
}

type Item = { key: string; icon: ReactNode; title: string };

/** ETL listing plus the warranty, shipping and checkout assurances an admin can switch per product. */
export default function ProductTrustBadges({
  warrantyLabel,
  freeShipping,
  certified,
  showWarranty = true,
  showShipping = true,
  showCheckout = true,
}: {
  warrantyLabel: string;
  freeShipping: boolean;
  certified: boolean;
  showWarranty?: boolean;
  showShipping?: boolean;
  showCheckout?: boolean;
}) {
  const candidates: (Item | false)[] = [
    showWarranty && {
      key: "warranty",
      icon: (
        <>
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <path d="m9 12 2 2 4-4" />
        </>
      ),
      title: `${warrantyLabel} warranty`,
    },
    showShipping && {
      key: "shipping",
      icon: (
        <>
          <rect x="1" y="3" width="15" height="13" rx="1" />
          <path d="M16 8h4l3 5v4h-7V8z" />
          <circle cx="5.5" cy="18.5" r="2.5" />
          <circle cx="18.5" cy="18.5" r="2.5" />
        </>
      ),
      title: freeShipping ? "Complimentary shipping" : "Standard shipping",
    },
    showCheckout && {
      key: "checkout",
      icon: (
        <>
          <rect x="4" y="11" width="16" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </>
      ),
      title: "Secure checkout",
    },
  ];
  const items = candidates.filter((i): i is Item => i !== false);

  if (!certified && items.length === 0) return null;

  return (
    <div className="rounded-2xl bg-ivory-soft p-4 ring-1 ring-line-light">
      {certified && (
        <div className="mb-3 flex items-center gap-3 border-b border-line-light pb-3">
          <Image src="/etl-logo.png" alt="ETL Listed" width={32} height={32} className="shrink-0 opacity-85" />
          <p className="text-[12px] text-ink">
            <span className="font-semibold">ETL certified.</span> <span className="text-ink-muted">Safety tested and listed.</span>
          </p>
        </div>
      )}
      {items.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-3">
          {items.map((item) => (
            <li key={item.key} className="flex items-center gap-2.5 text-[12px] leading-tight text-ink-muted">
              <Icon>{item.icon}</Icon>
              {item.title}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

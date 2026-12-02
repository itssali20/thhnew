import type { ReactNode } from "react";
import Link from "next/link";
import { getActiveShippingMessage } from "@/lib/shipping-message";
import { getDefaultWarrantyTerm } from "@/lib/warranty-terms";
import { getReadyToShipCount } from "@/lib/product-meta";

function TruckIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="1" y="4" width="14" height="12" rx="1" />
      <path d="M15 8h4l3 4v4h-7V8z" />
      <circle cx="5.5" cy="18.5" r="2" />
      <circle cx="17.5" cy="18.5" r="2" />
    </svg>
  );
}

function UsaIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function ReturnIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

function TradeIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20.5 7.3 12 2 3.5 7.3v9.4L12 22l8.5-5.3z" />
      <path d="M9 12h6M9 15.5h4" />
    </svg>
  );
}

export default async function TrustBar() {
  const [shippingMessage, warranty, readyToShipCount] = await Promise.all([
    getActiveShippingMessage(),
    getDefaultWarrantyTerm(),
    getReadyToShipCount(),
  ]);

  // Only claim "Ready to Ship" when there is genuinely in-stock inventory;
  // otherwise present a neutral, accurate fulfillment message.
  const fulfillment = readyToShipCount > 0
    ? { title: "Ready to Ship", sub: "In-stock products ship quickly from our Miami warehouse." }
    : { title: "Fulfilled from Miami", sub: "Shipped from our Miami, Florida facility" };

  const items: { icon: ReactNode; title: string; sub: string; href?: string }[] = [
    { icon: <TruckIcon />,  title: "Shipping",       sub: shippingMessage },
    { icon: <UsaIcon />,    title: fulfillment.title, sub: fulfillment.sub },
    { icon: <ShieldIcon />, title: warranty.label,   sub: warranty.text },
    { icon: <ReturnIcon />, title: "Easy Returns",   sub: "30-day return policy" },
    { icon: <LockIcon />,   title: "Secure Checkout", sub: "Protected payment processing" },
    { icon: <TradeIcon />,  title: "Trade Program",  sub: "Exclusive benefits for professionals", href: "/trade" },
  ];

  return (
    <section className="bg-[#F1EBDC] border-y border-hairline">
      <div className="max-w-375 mx-auto px-6 lg:px-12 py-7 lg:py-9">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-y-10 gap-x-6">
          {items.map((item, i) => {
            const content = (
              <>
                <span className="text-gold-soft shrink-0">{item.icon}</span>
                <div>
                  <p className="text-[13px] lg:text-[14px] tracking-[0.16em] uppercase font-semibold text-black">
                    {item.title}
                  </p>
                  <p className="text-[13px] lg:text-[14px] font-normal text-[#766C5C] mt-1">
                    {item.sub}
                  </p>
                </div>
              </>
            );
            const className = `flex items-start gap-4 justify-center lg:justify-start ${
              i < items.length - 1 ? "lg:border-r lg:border-hairline" : ""
            }`;
            return item.href ? (
              <Link key={item.title} href={item.href} className={`${className} hover:opacity-70 transition-opacity`}>
                {content}
              </Link>
            ) : (
              <div key={item.title} className={className}>
                {content}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

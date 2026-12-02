"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Logo from "@/components/ui/Logo";
import CartBadge from "@/components/layout/CartBadge";

export type NavCollectionGroup = {
  title: string;
  href: string;
  items: { label: string; href: string }[];
};
export type NavLinkItem = { label: string; href: string };

/* ── Brand lockup ── */

function ThhLogo() {
  return (
    <Link
      href="/"
      className="flex flex-col items-center leading-none flex-shrink-0 group transition-opacity duration-300 hover:opacity-80"
      aria-label="THH Living, home"
    >
      <Logo variant="compact" />
    </Link>
  );
}

/* ── Icons ── */

function SearchIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.35-4.35" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function HeartIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
      <line x1="3" y1="8" x2="21" y2="8" />
      <line x1="3" y1="16" x2="21" y2="16" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg width="9" height="6" viewBox="0 0 9 6" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" aria-hidden="true" className="mt-px transition-transform duration-300 group-hover/nav:rotate-180">
      <path d="M1 1l3.5 3.5L8 1" />
    </svg>
  );
}

/**
 * Top-level links either side of the logo. The first NAV_SPLIT entries render
 * to the left (after the Collections mega-menu trigger), the rest to the
 * right, so keep the two sides visually balanced when adding to this list.
 *
 * Kitchen & Bath is its own department rather than a lighting collection, so
 * it sits here beside Collections instead of inside the mega-menu.
 */
const SECONDARY_NAV = [
  { label: "Kitchen & Bath", href: "/kitchen-bath" },
  { label: "Special Offers", href: "/special-offers" },
  { label: "Design My Space", href: "/design" },
  { label: "Designers", href: "/designers" },
  { label: "Trade", href: "/trade" },
];

/** How many SECONDARY_NAV entries render left of the logo. */
const NAV_SPLIT = 3;

const STATIC_ANNOUNCEMENTS = [
  "Trade program, preferential pricing for designers",
];

/* ── Mega-menu panel ── */

function MegaMenu({
  mainCollections,
  shopBySpace,
  featured,
  open,
  onLinkClick,
}: {
  mainCollections: NavCollectionGroup[];
  shopBySpace: NavLinkItem[];
  featured: NavLinkItem[];
  open: boolean;
  onLinkClick: () => void;
}) {
  return (
    <div
      onClick={onLinkClick}
      className={`${open ? "visible opacity-100" : "invisible opacity-0"} transition-all duration-300 absolute left-0 right-0 top-full pt-5 z-40`}
    >
      {/* max-h + overflow-y-auto: the column count and each column's item
          list both grow as an admin adds categories/spaces/collections in
          Admin -> Categories, with no code change, so the panel's total
          height isn't fixed. Without a scroll boundary here, a panel taller
          than the viewport just got silently clipped at the bottom of the
          screen with no way to reach the rest, this menu is positioned
          relative to the fixed header (see the "static" comment above), so
          the page's own scroll never moves it into view. */}
      <div className="bg-night/95 backdrop-blur-md border-y border-hairline shadow-[0_30px_80px_rgba(0,0,0,0.6)] max-h-[calc(100vh-110px)] overflow-y-auto mega-menu-scroll">
        <div className="max-w-[1500px] mx-auto px-6 lg:px-12 py-12">
          {/* Main collections, always one row: divides evenly across however
              many active main categories exist, so adding/removing one in
              Admin -> Categories never leaves an orphaned column wrapping
              under a taller neighbor. */}
          <div className="flex gap-x-8 gap-y-10">
            {mainCollections.map((col) => (
              <div key={col.title} className="flex-1 min-w-0">
                <Link
                  href={col.href}
                  className="block font-serif text-[18px] font-light text-warm-white hover:text-gold-soft transition-colors duration-300 mb-1"
                >
                  {col.title}
                </Link>
                <span className="block h-px w-8 bg-gold-soft/40 mb-4" />
                <ul className="space-y-2.5">
                  {col.items.map((item) => (
                    <li key={item.label}>
                      <Link
                        href={item.href}
                        className="text-[12px] font-light text-warm-white/85 hover:text-gold-soft transition-colors duration-200"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Shop by Space + Featured */}
          <div className="grid grid-cols-1 lg:grid-cols-[3fr_2fr] gap-8 lg:gap-12 mt-12 pt-10 border-t border-hairline">
            <div>
              <p className="text-[11px] tracking-[0.22em] uppercase font-light text-gold-soft mb-4">
                Shop by Space
              </p>
              <ul className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-2.5">
                {shopBySpace.map((s) => (
                  <li key={s.label}>
                    <Link
                      href={s.href}
                      className="text-[12px] font-light text-warm-white/85 hover:text-gold-soft transition-colors duration-200"
                    >
                      {s.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div className="lg:border-l border-hairline lg:pl-12">
              <p className="text-[11px] tracking-[0.22em] uppercase font-light text-gold-soft mb-4">
                Featured
              </p>
              <ul className="grid grid-cols-2 gap-x-6 gap-y-2.5">
                {featured.map((f) => (
                  <li key={f.label}>
                    <Link
                      href={f.href}
                      className="text-[12px] font-light text-warm-white/85 hover:text-gold-soft transition-colors duration-200"
                    >
                      {f.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Header ── */

export default function HeaderClient({
  mainCollections,
  shopBySpace,
  featured,
  shippingMessage,
  warrantyAnnouncement,
}: {
  mainCollections: NavCollectionGroup[];
  shopBySpace: NavLinkItem[];
  featured: NavLinkItem[];
  shippingMessage: string;
  warrantyAnnouncement: string;
}) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const announcements = [shippingMessage, warrantyAnnouncement, ...STATIC_ANNOUNCEMENTS];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50">
        {/* Announcement marquee, light theme for contrast against the dark nav */}
        <div className="marquee-track overflow-hidden bg-ivory border-b border-line-light">
          <div className="flex w-max animate-marquee">
            {[...announcements, ...announcements].map((line, i) => (
              <span
                key={i}
                className="flex items-center gap-3 px-10 py-2.5 text-[11px] tracking-[0.22em] uppercase font-medium text-ink-muted whitespace-nowrap"
              >
                <span className="text-gold-ink">✦</span>
                {line}
              </span>
            ))}
          </div>
        </div>

        {/* Main bar */}
        <div
          className={`transition-all duration-500 ${
            scrolled
              ? "bg-night/85 backdrop-blur-md border-b border-hairline shadow-[0_8px_40px_rgba(0,0,0,0.45)]"
              : "bg-night border-b border-hairline/40"
          }`}
        >
          <div className="max-w-[1500px] mx-auto px-6 lg:px-12">
            <div
              className={`grid grid-cols-[1fr_auto_1fr] items-center transition-[height] duration-500 ${
                scrolled ? "h-[64px] lg:h-[72px]" : "h-[78px] lg:h-[88px]"
              }`}
            >

              {/* Left: nav (desktop) / menu (mobile) */}
              <div className="flex items-center">
                <button
                  className="lg:hidden text-warm-white"
                  aria-label={open ? "Close menu" : "Open menu"}
                  onClick={() => setOpen(!open)}
                >
                  {open ? <CloseIcon /> : <MenuIcon />}
                </button>
                <nav className="hidden lg:flex items-center gap-8">
                  {/* Collections, triggers mega-menu */}
                  <div
                    className="group/nav static"
                    onMouseEnter={() => setMegaOpen(true)}
                    onMouseLeave={() => setMegaOpen(false)}
                  >
                    <Link
                      href="/collections"
                      className="nav-link flex items-center gap-1.5 text-[11px] tracking-[0.22em] uppercase font-medium text-warm-muted hover:text-warm-white transition-colors duration-300"
                    >
                      Collections
                      <ChevronIcon />
                    </Link>
                    <MegaMenu
                      mainCollections={mainCollections}
                      shopBySpace={shopBySpace}
                      featured={featured}
                      open={megaOpen}
                      onLinkClick={() => setMegaOpen(false)}
                    />
                  </div>
                  {SECONDARY_NAV.slice(0, NAV_SPLIT).map((link) => (
                    <Link
                      key={link.label}
                      href={link.href}
                      className="nav-link text-[11px] tracking-[0.22em] uppercase font-medium text-warm-muted hover:text-warm-white transition-colors duration-300"
                    >
                      {link.label}
                    </Link>
                  ))}
                </nav>
              </div>

              {/* Center: logo */}
              <ThhLogo />

              {/* Right: nav + CTA + icons */}
              <div className="flex items-center justify-end gap-5 lg:gap-7">
                <nav className="hidden lg:flex items-center gap-7">
                  {SECONDARY_NAV.slice(NAV_SPLIT).map((link) => (
                    <Link
                      key={link.label}
                      href={link.href}
                      className="nav-link text-[11px] tracking-[0.22em] uppercase font-medium text-warm-muted hover:text-warm-white transition-colors duration-300"
                    >
                      {link.label}
                    </Link>
                  ))}
                  <Link
                    href="/contact"
                    className="group inline-flex items-center gap-2 bg-gold-soft text-night text-[10.5px] tracking-[0.22em] uppercase font-semibold px-5 py-2.5 rounded-sm hover:bg-gold-bright transition-colors duration-300 shadow-[0_4px_18px_rgba(184,147,90,0.28)]"
                  >
                    Book a Consultation
                    <span className="transition-transform duration-300 group-hover:translate-x-0.5">→</span>
                  </Link>
                </nav>
                <div className="flex items-center gap-5 text-warm-white">
                  <Link href="/search" aria-label="Search" className="hover:text-gold-soft transition-colors duration-300">
                    <SearchIcon />
                  </Link>
                  <Link href="/wishlist" aria-label="Wishlist" className="hidden sm:block hover:text-gold-soft transition-colors duration-300">
                    <HeartIcon />
                  </Link>
                  <Link href="/account" aria-label="Account" className="hidden sm:block hover:text-gold-soft transition-colors duration-300">
                    <UserIcon />
                  </Link>
                  <CartBadge />
                </div>
              </div>

            </div>
          </div>
        </div>
      </header>

      {/* Mobile overlay */}
      {open && (
        <div className="fixed inset-0 z-40 bg-night pt-[132px] overflow-y-auto lg:hidden animate-fade-in">
          <nav className="flex flex-col px-8 py-8">
            {mainCollections.map((col, i) => {
              const isOpen = expanded === col.title;
              return (
                <div key={col.title} className="border-b border-hairline animate-rise" style={{ animationDelay: `${80 + i * 50}ms` }}>
                  <button
                    onClick={() => setExpanded(isOpen ? null : col.title)}
                    className="w-full flex items-center justify-between py-5 font-serif text-[26px] font-light text-warm-white"
                  >
                    {col.title}
                    <span className={`text-gold-soft text-lg transition-transform duration-300 ${isOpen ? "rotate-45" : ""}`}>+</span>
                  </button>
                  {isOpen && (
                    <ul className="pb-5 pl-1 space-y-3 animate-fade-in">
                      {col.items.map((item) => (
                        <li key={item.label}>
                          <Link
                            href={item.href}
                            onClick={() => setOpen(false)}
                            className="text-[13px] font-light text-warm-muted hover:text-gold-soft transition-colors"
                          >
                            {item.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}

            {SECONDARY_NAV.map((link, i) => (
              <Link
                key={link.label}
                href={link.href}
                className="font-serif text-2xl font-light text-warm-white border-b border-hairline py-5 hover:text-gold-soft transition-colors animate-rise"
                style={{ animationDelay: `${340 + i * 50}ms` }}
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            ))}

            <Link
              href="/contact"
              onClick={() => setOpen(false)}
              className="mt-8 inline-flex items-center justify-center gap-3 border border-gold-soft/60 text-gold-soft text-[11px] tracking-[0.24em] uppercase font-light px-8 py-4 hover:bg-gold-soft hover:text-night transition-colors duration-300"
            >
              Book a Consultation
            </Link>
            <div className="flex gap-8 mt-8 text-[11px] tracking-[0.24em] uppercase text-warm-muted">
              <Link href="/wishlist" onClick={() => setOpen(false)} className="hover:text-warm-white">Wishlist</Link>
              <Link href="/account" onClick={() => setOpen(false)} className="hover:text-warm-white">Account</Link>
              <Link href="/contact" onClick={() => setOpen(false)} className="hover:text-warm-white">Contact</Link>
            </div>
          </nav>
        </div>
      )}
    </>
  );
}

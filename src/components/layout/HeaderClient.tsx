"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import Logo from "@/components/ui/Logo";
import CartBadge from "@/components/layout/CartBadge";
import { gsap, ScrollTrigger, useGSAP, prefersReducedMotion } from "@/lib/gsap";

export type NavCollectionGroup = {
  title: string;
  href: string;
  image: string;
  items: { label: string; href: string }[];
};
export type NavLinkItem = { label: string; href: string };

const NAV_LEFT: NavLinkItem[] = [
  { label: "Kitchen & Bath", href: "/kitchen-bath" },
  { label: "Offers", href: "/special-offers" },
];

const NAV_RIGHT: NavLinkItem[] = [
  { label: "Design My Space", href: "/design" },
  { label: "Trade", href: "/trade" },
];

const UTILITY_LINKS: NavLinkItem[] = [
  { label: "Track Order", href: "/track-order" },
  { label: "Book a Consultation", href: "/contact" },
];

const DISCOVER_LINKS: NavLinkItem[] = [
  { label: "Design My Space", href: "/design" },
  { label: "Designers", href: "/designers" },
  { label: "Journal", href: "/journal" },
  { label: "Membership", href: "/membership" },
];

const STATIC_ANNOUNCEMENTS = ["Trade program, preferential pricing for designers"];

const ANNOUNCEMENT_INTERVAL_MS = 5000;
const MEGA_CLOSE_DELAY_MS = 140;

/* ── Icons ── */

function Icon({ d, size = 18 }: { d: ReactNode; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {d}
    </svg>
  );
}

const SearchIcon = () => <Icon d={<><circle cx="11" cy="11" r="7.5" /><path d="m20.5 20.5-4.2-4.2" /></>} />;
const UserIcon = () => <Icon d={<><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>} />;
const HeartIcon = () => (
  <Icon d={<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />} />
);
const CloseIcon = () => <Icon size={22} d={<path d="M18 6 6 18M6 6l12 12" />} />;

/* ── Pieces ── */

function NavItem({ link, active }: { link: NavLinkItem; active: boolean }) {
  return (
    <Link
      href={link.href}
      aria-current={active ? "page" : undefined}
      className={`group relative py-2 text-[12px] font-medium uppercase tracking-[0.2em] transition-colors duration-300 ${
        active ? "text-warm-white" : "text-warm-white/75 hover:text-warm-white"
      }`}
    >
      {link.label}
      <span
        aria-hidden
        className={`absolute inset-x-0 -bottom-0.5 h-px origin-center bg-gold-bright transition-transform duration-500 ease-out ${
          active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
        }`}
      />
    </Link>
  );
}

function IconLink({ href, label, children, className = "" }: { href: string; label: string; children: ReactNode; className?: string }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className={`flex size-10 items-center justify-center rounded-full text-warm-white transition-colors duration-300 hover:bg-warm-white/10 hover:text-gold-bright ${className}`}
    >
      {children}
    </Link>
  );
}

function Announcements({ messages }: { messages: string[] }) {
  const [index, setIndex] = useState(0);
  const textRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (messages.length < 2) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % messages.length), ANNOUNCEMENT_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [messages.length]);

  useGSAP(
    () => {
      if (!textRef.current || prefersReducedMotion()) return;
      gsap.fromTo(textRef.current, { yPercent: 110, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.7, ease: "power3.out" });
    },
    { dependencies: [index] }
  );

  return (
    <p className="min-w-0 overflow-hidden">
      <span ref={textRef} className="block truncate">
        <span aria-hidden className="mr-2.5 text-gold-bright">✦</span>
        {messages[index]}
      </span>
    </p>
  );
}

function MegaMenu({
  id,
  panelRef,
  collections,
  shopBySpace,
  featured,
  onNavigate,
  onPointerEnter,
  onPointerLeave,
}: {
  id: string;
  panelRef: RefObject<HTMLDivElement | null>;
  collections: NavCollectionGroup[];
  shopBySpace: NavLinkItem[];
  featured: NavLinkItem[];
  onNavigate: () => void;
  onPointerEnter: () => void;
  onPointerLeave: () => void;
}) {
  const [active, setActive] = useState(0);
  const detailRef = useRef<HTMLDivElement>(null);
  const current = collections[active] ?? collections[0];

  useGSAP(
    () => {
      if (!detailRef.current || prefersReducedMotion()) return;
      gsap.fromTo(
        detailRef.current.querySelectorAll("[data-mega-sub]"),
        { y: 10, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.45, stagger: 0.03, ease: "power3.out" }
      );
      gsap.fromTo(
        detailRef.current.querySelector("[data-mega-image]"),
        { scale: 1.06, autoAlpha: 0.4 },
        { scale: 1, autoAlpha: 1, duration: 0.8, ease: "power3.out" }
      );
    },
    { dependencies: [active], scope: detailRef }
  );

  if (!current) return null;

  return (
    <div
      ref={panelRef}
      id={id}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      className="absolute inset-x-0 top-full hidden"
    >
      <div className="border-y border-hairline bg-[#1a1712]/97 shadow-[0_40px_80px_rgba(0,0,0,0.55)] backdrop-blur-xl">
        <div className="mega-menu-scroll mx-auto grid max-h-[calc(100vh-140px)] max-w-375 grid-cols-[220px_1fr_380px] gap-12 overflow-y-auto px-12 py-12 xl:grid-cols-[260px_1fr_440px]">
          <ul className="flex flex-col gap-1" aria-label="Collections">
            {collections.map((col, i) => {
              const selected = i === active;
              return (
                <li key={col.title} data-mega-item>
                  <Link
                    href={col.href}
                    onClick={onNavigate}
                    onPointerEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    className={`group flex items-center gap-3 py-2 font-serif text-[22px] leading-tight transition-colors duration-300 xl:text-[24px] ${
                      selected ? "text-warm-white" : "text-warm-muted hover:text-warm-white"
                    }`}
                  >
                    <span
                      aria-hidden
                      className={`h-px bg-gold-bright transition-all duration-500 ${selected ? "w-6" : "w-0 group-hover:w-3"}`}
                    />
                    {col.title}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div ref={detailRef} className="contents">
            <div data-mega-item className="min-w-0 border-l border-hairline pl-12">
              <p data-mega-sub className="mb-6 text-[11px] font-semibold uppercase tracking-[0.3em] text-gold-bright">
                {current.title}
              </p>
              <ul className="grid grid-cols-2 gap-x-10 gap-y-3.5">
                {current.items.map((item) => (
                  <li key={item.href} data-mega-sub>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      className="text-[15px] text-warm-white/85 transition-colors duration-200 hover:text-gold-bright"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
              <Link
                data-mega-sub
                href={current.href}
                onClick={onNavigate}
                className="group mt-9 inline-flex items-center gap-2.5 border-b border-warm-white/30 pb-1.5 text-[12px] font-semibold uppercase tracking-[0.18em] text-warm-white transition-colors hover:border-gold-bright hover:text-gold-bright"
              >
                Shop all {current.title}
                <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-1">→</span>
              </Link>
            </div>

            <Link
              data-mega-item
              href={current.href}
              onClick={onNavigate}
              className="group relative block aspect-4/3 overflow-hidden bg-night"
            >
              <span data-mega-image className="absolute inset-0">
                <Image
                  src={current.image}
                  alt=""
                  fill
                  sizes="440px"
                  className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105"
                />
              </span>
              <span aria-hidden className="absolute inset-0 bg-linear-to-t from-night/85 via-night/10 to-transparent" />
              <span className="absolute inset-x-6 bottom-5 flex items-end justify-between">
                <span className="font-serif text-[24px] text-warm-white">{current.title}</span>
                <span aria-hidden className="text-warm-white transition-transform duration-300 group-hover:translate-x-1">→</span>
              </span>
            </Link>
          </div>
        </div>

        <div className="border-t border-hairline">
          <div className="mx-auto flex max-w-375 flex-wrap items-center justify-between gap-x-12 gap-y-5 px-12 py-6">
            {shopBySpace.length > 0 && (
              <div data-mega-item className="flex flex-wrap items-center gap-2">
                <span className="mr-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-warm-muted">Shop by space</span>
                {shopBySpace.slice(0, 8).map((s) => (
                  <Link
                    key={s.href}
                    href={s.href}
                    onClick={onNavigate}
                    className="rounded-full border border-warm-white/15 px-3.5 py-1.5 text-[13px] text-warm-white/85 transition-colors duration-300 hover:border-gold-bright hover:text-gold-bright"
                  >
                    {s.label}
                  </Link>
                ))}
              </div>
            )}
            {featured.length > 0 && (
              <div data-mega-item className="flex flex-wrap items-center gap-x-6 gap-y-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.24em] text-warm-muted">Featured</span>
                {featured.map((f) => (
                  <Link
                    key={f.href}
                    href={f.href}
                    onClick={onNavigate}
                    className="text-[13px] text-warm-white/85 transition-colors hover:text-gold-bright"
                  >
                    {f.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function MobileMenu({
  open,
  onClose,
  collections,
  shopBySpace,
}: {
  open: boolean;
  onClose: () => void;
  collections: NavCollectionGroup[];
  shopBySpace: NavLinkItem[];
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const reduced = prefersReducedMotion();
      if (open) {
        gsap.set(root, { display: "flex" });
        if (reduced) {
          gsap.set(root, { autoAlpha: 1 });
        } else {
          gsap.fromTo(root, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35, ease: "power2.out" });
          gsap.fromTo(
            root.querySelectorAll("[data-drawer-item]"),
            { y: 26, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.6, stagger: 0.045, delay: 0.1, ease: "power3.out" }
          );
        }
        closeRef.current?.focus();
      } else {
        gsap.to(root, {
          autoAlpha: 0,
          duration: reduced ? 0 : 0.25,
          ease: "power2.in",
          onComplete: () => {
            gsap.set(root, { display: "none" });
          },
        });
      }
    },
    { dependencies: [open], scope: rootRef }
  );

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      root.querySelectorAll<HTMLElement>("[data-accordion]").forEach((panel) => {
        const isOpen = panel.dataset.accordion === expanded;
        gsap.to(panel, {
          height: isOpen ? "auto" : 0,
          duration: prefersReducedMotion() ? 0 : 0.45,
          ease: "power3.inOut",
        });
      });
    },
    { dependencies: [expanded], scope: rootRef }
  );

  return (
    <div
      ref={rootRef}
      id="mobile-menu"
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      className="fixed inset-0 z-60 hidden flex-col bg-night lg:hidden"
    >
      <div className="flex h-18 shrink-0 items-center justify-between border-b border-hairline px-5">
        <Link href="/" onClick={onClose} aria-label="THH Living, home">
          <Logo variant="compact" />
        </Link>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close menu"
          className="flex size-11 items-center justify-center rounded-full text-warm-white transition-colors hover:bg-warm-white/10"
        >
          <CloseIcon />
        </button>
      </div>

      <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-6 pb-10 pt-4">
        <ul>
          {collections.map((col) => {
            const isOpen = expanded === col.title;
            return (
              <li key={col.title} data-drawer-item className="border-b border-hairline">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setExpanded(isOpen ? null : col.title)}
                  className="flex w-full items-center justify-between py-5 text-left font-serif text-[26px] text-warm-white"
                >
                  {col.title}
                  <span
                    aria-hidden
                    className={`text-[22px] text-gold-bright transition-transform duration-300 ${isOpen ? "rotate-45" : ""}`}
                  >
                    +
                  </span>
                </button>
                <div data-accordion={col.title} className="h-0 overflow-hidden">
                  <ul className="grid grid-cols-2 gap-x-6 gap-y-3.5 pb-6">
                    {col.items.map((item) => (
                      <li key={item.href}>
                        <Link href={item.href} onClick={onClose} className="text-[15px] text-warm-muted transition-colors hover:text-gold-bright">
                          {item.label}
                        </Link>
                      </li>
                    ))}
                    <li className="col-span-2">
                      <Link
                        href={col.href}
                        onClick={onClose}
                        className="text-[12px] font-semibold uppercase tracking-[0.18em] text-gold-bright"
                      >
                        Shop all {col.title} →
                      </Link>
                    </li>
                  </ul>
                </div>
              </li>
            );
          })}
          {[...NAV_LEFT, ...NAV_RIGHT].map((link) => (
            <li key={link.href} data-drawer-item className="border-b border-hairline">
              <Link href={link.href} onClick={onClose} className="block py-5 font-serif text-[26px] text-warm-white">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        {shopBySpace.length > 0 && (
          <div data-drawer-item className="mt-9">
            <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.24em] text-warm-muted">Shop by space</p>
            <div className="flex flex-wrap gap-2">
              {shopBySpace.map((s) => (
                <Link
                  key={s.href}
                  href={s.href}
                  onClick={onClose}
                  className="rounded-full border border-warm-white/15 px-4 py-2 text-[14px] text-warm-white/85"
                >
                  {s.label}
                </Link>
              ))}
            </div>
          </div>
        )}

        <Link
          data-drawer-item
          href="/contact"
          onClick={onClose}
          className="mt-10 flex h-14 items-center justify-center gap-3 bg-gold-bright text-[13px] font-bold uppercase tracking-[0.16em] text-ink"
        >
          Book a Consultation →
        </Link>
        <div data-drawer-item className="mt-8 grid grid-cols-2 gap-3 text-[13px] uppercase tracking-[0.16em] text-warm-muted">
          <Link href="/account" onClick={onClose} className="py-2 hover:text-warm-white">Account</Link>
          <Link href="/wishlist" onClick={onClose} className="py-2 hover:text-warm-white">Wishlist</Link>
          <Link href="/track-order" onClick={onClose} className="py-2 hover:text-warm-white">Track Order</Link>
          {DISCOVER_LINKS.slice(1).map((l) => (
            <Link key={l.href} href={l.href} onClick={onClose} className="py-2 hover:text-warm-white">
              {l.label}
            </Link>
          ))}
        </div>
      </nav>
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
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const headerRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<number | null>(null);
  const lockedRef = useRef(false);

  const announcements = [shippingMessage, warrantyAnnouncement, ...STATIC_ANNOUNCEMENTS].filter(Boolean);
  const solid = !isHome || scrolled || megaOpen;

  const cancelClose = useCallback(() => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = null;
  }, []);
  const openMega = useCallback(() => {
    cancelClose();
    setMegaOpen(true);
  }, [cancelClose]);
  const scheduleClose = useCallback(() => {
    cancelClose();
    closeTimer.current = window.setTimeout(() => setMegaOpen(false), MEGA_CLOSE_DELAY_MS);
  }, [cancelClose]);
  const closeAll = useCallback(() => {
    cancelClose();
    setMegaOpen(false);
    setMobileOpen(false);
  }, [cancelClose]);

  useEffect(() => cancelClose, [cancelClose]);

  useEffect(() => {
    lockedRef.current = megaOpen || mobileOpen;
    if (lockedRef.current && headerRef.current) gsap.to(headerRef.current, { yPercent: 0, duration: 0.3, overwrite: true });
  }, [megaOpen, mobileOpen]);

  useEffect(() => {
    document.documentElement.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [mobileOpen]);

  useEffect(() => {
    if (!megaOpen && !mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const wasMega = megaOpen;
      closeAll();
      if (wasMega) triggerRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [megaOpen, mobileOpen, closeAll]);

  // Hide on scroll down, reveal on scroll up.
  useGSAP(
    () => {
      const header = headerRef.current;
      if (!header) return;
      const trigger = ScrollTrigger.create({
        start: 0,
        end: "max",
        onUpdate: (self) => {
          const y = self.scroll();
          setScrolled(y > 12);
          if (lockedRef.current) return;
          const hide = self.direction === 1 && y > 260;
          gsap.to(header, {
            yPercent: hide ? -100 : 0,
            duration: prefersReducedMotion() ? 0 : 0.5,
            ease: "power3.out",
            overwrite: true,
          });
        },
      });
      setScrolled(window.scrollY > 12);
      return () => trigger.kill();
    },
    { scope: headerRef }
  );

  // Mega-menu reveal.
  useGSAP(
    () => {
      const panel = panelRef.current;
      if (!panel) return;
      const reduced = prefersReducedMotion();
      if (megaOpen) {
        gsap.set(panel, { display: "block" });
        if (reduced) return;
        gsap.fromTo(panel, { clipPath: "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.6, ease: "power4.out" });
        gsap.fromTo(
          panel.querySelectorAll("[data-mega-item]"),
          { y: 16, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.55, stagger: 0.035, delay: 0.12, ease: "power3.out" }
        );
      } else {
        gsap.to(panel, {
          clipPath: "inset(0% 0% 100% 0%)",
          duration: reduced ? 0 : 0.35,
          ease: "power3.in",
          onComplete: () => {
            gsap.set(panel, { display: "none" });
          },
        });
      }
    },
    { dependencies: [megaOpen] }
  );

  const shopActive = pathname.startsWith("/collections");

  return (
    <>
      <header ref={headerRef} className="fixed inset-x-0 top-0 z-50">
        {/* Utility bar */}
        <div
          className={`border-b text-[11px] uppercase tracking-[0.2em] transition-colors duration-500 ${
            solid ? "border-hairline bg-[#0f0d0a] text-warm-muted" : "border-warm-white/10 bg-black/25 text-warm-white/80"
          }`}
        >
          <div className="mx-auto flex h-9 max-w-375 items-center justify-center gap-8 px-5 lg:justify-between lg:px-12">
            <Announcements messages={announcements} />
            <nav aria-label="Utility" className="hidden shrink-0 items-center gap-7 lg:flex">
              {UTILITY_LINKS.map((l) => (
                <Link key={l.href} href={l.href} className="transition-colors hover:text-gold-bright">
                  {l.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>

        {/* Main bar */}
        <div
          className={`border-b transition-[background-color,border-color,box-shadow] duration-500 ${
            solid
              ? "border-hairline bg-night/92 shadow-[0_12px_40px_rgba(0,0,0,0.35)] backdrop-blur-xl"
              : "border-warm-white/10 bg-transparent"
          }`}
        >
          <div className="mx-auto grid h-18 max-w-375 grid-cols-[1fr_auto_1fr] items-center px-3 sm:px-5 lg:h-21 lg:px-12">
            <div className="flex items-center gap-9">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open menu"
                aria-expanded={mobileOpen}
                aria-controls="mobile-menu"
                className="flex size-11 items-center justify-center rounded-full text-warm-white transition-colors hover:bg-warm-white/10 lg:hidden"
              >
                <Icon size={22} d={<path d="M4 8h16M4 16h11" />} />
              </button>
              <nav aria-label="Main" className="hidden items-center gap-9 lg:flex">
                <button
                  ref={triggerRef}
                  type="button"
                  aria-expanded={megaOpen}
                  aria-controls="mega-menu"
                  onClick={() => (megaOpen ? setMegaOpen(false) : openMega())}
                  onPointerEnter={openMega}
                  onPointerLeave={scheduleClose}
                  className={`group relative flex items-center gap-2 py-2 text-[12px] font-medium uppercase tracking-[0.2em] transition-colors duration-300 ${
                    megaOpen || shopActive ? "text-warm-white" : "text-warm-white/75 hover:text-warm-white"
                  }`}
                >
                  Shop
                  <svg
                    width="9"
                    height="6"
                    viewBox="0 0 9 6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    aria-hidden="true"
                    className={`transition-transform duration-300 ${megaOpen ? "rotate-180" : ""}`}
                  >
                    <path d="M1 1l3.5 3.5L8 1" />
                  </svg>
                  <span
                    aria-hidden
                    className={`absolute inset-x-0 -bottom-0.5 h-px origin-center bg-gold-bright transition-transform duration-500 ${
                      megaOpen || shopActive ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                    }`}
                  />
                </button>
                {NAV_LEFT.map((link) => (
                  <NavItem key={link.href} link={link} active={pathname.startsWith(link.href)} />
                ))}
              </nav>
            </div>

            <Link
              href="/"
              aria-label="THH Living, home"
              onClick={closeAll}
              className="flex shrink-0 justify-center transition-opacity duration-300 hover:opacity-80"
            >
              <Logo variant="compact" />
            </Link>

            <div className="flex items-center justify-end gap-9">
              <nav aria-label="Secondary" className="hidden items-center gap-9 xl:flex">
                {NAV_RIGHT.map((link) => (
                  <NavItem key={link.href} link={link} active={pathname.startsWith(link.href)} />
                ))}
              </nav>
              <div className="flex items-center gap-0.5 sm:gap-1">
                <IconLink href="/search" label="Search">
                  <SearchIcon />
                </IconLink>
                <IconLink href="/account" label="Account" className="hidden sm:flex">
                  <UserIcon />
                </IconLink>
                <IconLink href="/wishlist" label="Wishlist" className="hidden sm:flex">
                  <HeartIcon />
                </IconLink>
                <span className="flex size-10 items-center justify-center text-warm-white">
                  <CartBadge />
                </span>
              </div>
            </div>
          </div>
        </div>

        <MegaMenu
          id="mega-menu"
          panelRef={panelRef}
          collections={mainCollections}
          shopBySpace={shopBySpace}
          featured={featured}
          onNavigate={closeAll}
          onPointerEnter={cancelClose}
          onPointerLeave={scheduleClose}
        />
      </header>

      {/* Dims the page behind the open mega-menu; click to dismiss. */}
      <div
        aria-hidden
        onClick={() => setMegaOpen(false)}
        className={`fixed inset-0 z-40 hidden bg-black/45 backdrop-blur-[2px] transition-opacity duration-500 lg:block ${
          megaOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <MobileMenu open={mobileOpen} onClose={() => setMobileOpen(false)} collections={mainCollections} shopBySpace={shopBySpace} />
    </>
  );
}

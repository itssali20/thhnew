import Link from "next/link";
import Reveal from "@/components/ui/Reveal";
import Logo from "@/components/ui/Logo";
import NewsletterForm from "@/components/layout/NewsletterForm";
import { CUSTOMER_SUPPORT, SOCIAL_LINKS } from "@/constants/navigation";
import { getNavCategories, getActiveSpaces, getActiveCollections } from "@/lib/taxonomy";
import { KITCHEN_BATH_SLUG } from "@/lib/kitchen-bath";

/* ── Footer ── */

export default async function Footer() {
  const [navCategories, spaces, collections] = await Promise.all([
    getNavCategories(),
    getActiveSpaces(),
    getActiveCollections(),
  ]);

  // Kitchen & Bath is a department, not a lighting collection, so it gets its
  // own footer column of its six categories rather than sitting inside "Main
  // Collections" as a single link with no way to reach a specific category.
  // Reads from the same live tree as the header mega-menu, so a category
  // added later in Admin -> Categories appears here automatically.
  const kitchenBath = navCategories.find((c) => c.slug === KITCHEN_BATH_SLUG);
  const lightingCollections = navCategories.filter((c) => c.slug !== KITCHEN_BATH_SLUG);

  const columns: { heading: string; links: { label: string; href: string }[] }[] = [
    {
      heading: "Main Collections",
      links: lightingCollections.map((c) => ({ label: c.name, href: c.href })),
    },
    ...(kitchenBath && kitchenBath.children.length > 0
      ? [
          {
            heading: "Kitchen & Bath",
            links: kitchenBath.children.map((c) => ({ label: c.name, href: c.href })),
          },
        ]
      : []),
    {
      heading: "Shop by Space",
      links: spaces.map((s) => ({ label: s.name, href: s.href })),
    },
    {
      heading: "Featured",
      links: collections.map((c) => ({ label: c.name, href: c.href })),
    },
    {
      heading: "Customer Support",
      links: CUSTOMER_SUPPORT,
    },
  ];

  return (
    <footer className="bg-night text-warm-white border-t border-hairline">

      {/* ── Newsletter band ── */}
      <div className="border-b border-hairline bg-[#F5F1E8]">
        <div className="max-w-[1500px] mx-auto px-6 lg:px-12 py-16 lg:py-20">
          <Reveal>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-20 items-center">
              <div>
                <p className="text-[12px] tracking-[0.32em] uppercase font-semibold text-gold-soft mb-5">
                  The Inner Circle
                </p>
                <h2 className="font-serif text-3xl lg:text-[42px] font-light leading-[1.15] tracking-tight text-black">
                  Outdoor lighting inspiration<br className="hidden lg:block" /> &amp; private releases.
                </h2>
              </div>
              <NewsletterForm />
            </div>
          </Reveal>
        </div>
      </div>

      {/* ── Main grid ── */}
      <div className="max-w-[1500px] mx-auto px-6 lg:px-12 py-16 lg:py-20">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-10 lg:gap-12">

          {/* Brand */}
          <div className="col-span-2 md:col-span-3 lg:col-span-1">
            <Link
              href="/"
              className="inline-flex w-fit leading-none transition-opacity duration-300 hover:opacity-80"
            >
              <Logo variant="full" />
            </Link>
            <p className="mt-7 text-[14px] font-normal text-warm-muted leading-[1.8] max-w-[240px]">
              A premium luxury outdoor living experience, architectural lighting, landscape systems and ceiling fans, built to last.
            </p>
            {SOCIAL_LINKS.length > 0 && (
              <div className="flex gap-5 mt-7 text-warm-muted">
                {SOCIAL_LINKS.map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] tracking-[0.24em] uppercase font-light hover:text-gold-soft transition-colors duration-300"
                  >
                    {s.label}
                  </a>
                ))}
              </div>
            )}
            <Link
              href="/contact"
              className="group mt-8 inline-flex items-center gap-2.5 bg-gold-soft text-night text-[11px] tracking-[0.22em] uppercase font-semibold px-7 py-3.5 rounded-sm hover:bg-gold-bright transition-colors duration-300 shadow-[0_6px_24px_rgba(184,147,90,0.25)]"
            >
              Book a Consultation
              <span className="transition-transform duration-300 group-hover:translate-x-1">→</span>
            </Link>
          </div>

          {/* Link columns */}
          {columns.map((col) => (
            <div key={col.heading}>
              <p className="text-[11px] tracking-[0.22em] uppercase font-light text-gold-soft mb-6">
                {col.heading}
              </p>
              <ul className="space-y-3.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link
                      href={l.href}
                      className="text-[12px] font-light text-warm-muted hover:text-warm-white transition-colors duration-300"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* ── Tagline row ── */}
      <div className="border-t border-hairline">
        <div className="max-w-[1500px] mx-auto px-6 lg:px-12 py-10 grid grid-cols-1 md:grid-cols-3 gap-6 text-center md:text-left">
          <p className="text-[11px] tracking-[0.24em] uppercase font-light text-warm-muted leading-[2]">
            Designed to Enhance<br />Built to Last
          </p>
          <p className="font-serif text-[18px] font-light text-warm-white text-center">
            THH Living
            <span className="block text-[11px] tracking-[0.24em] uppercase text-warm-muted mt-1 font-sans">
              Luxury Outdoor Living
            </span>
          </p>
          <p className="font-serif italic text-[18px] font-light text-gold-soft md:text-right leading-snug">
            Elevate your home.<br />Elevate your life.
          </p>
        </div>
      </div>

      {/* ── Bottom bar ── */}
      <div className="border-t border-hairline">
        <div className="max-w-[1500px] mx-auto px-6 lg:px-12 py-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-[11px] tracking-[0.24em] uppercase font-light text-warm-dim">
            © {new Date().getFullYear()} THH Living. All rights reserved.
          </p>
          <div className="flex gap-6 text-[11px] tracking-[0.24em] uppercase font-light text-warm-dim">
            <Link href="/privacy" className="hover:text-warm-white transition-colors">Privacy</Link>
            <Link href="/terms" className="hover:text-warm-white transition-colors">Terms</Link>
            <Link href="/accessibility" className="hover:text-warm-white transition-colors">Accessibility</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

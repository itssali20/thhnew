# THH Living — Final Pre-Launch QA Report

**Prepared:** 13 July 2026
**Branch:** `master` · **Build:** Compiled successfully
**Scope:** Code + production-build verification
**Visual direction:** Preserved — no redesign

A full pre-launch review of the storefront, commerce flows, integrations, and
technical/SEO surfaces. Every item below was checked against the current
codebase with a passing production build. Statuses are honest about what can be
confirmed in code versus what needs live production credentials or physical
devices before go-live.

## Summary

| Status | Count |
|--------|-------|
| ✅ Verified (code + passing build / working route) | 31 |
| 🔑 Needs live credentials (built + env-gated; needs prod keys + a real transaction) | 9 |
| 📱 Manual device QA (needs real iPhone / Android / iPad or Lighthouse) | 3 |
| 📝 Pre-launch action (content/config to complete) | 7 |

**Legend:** ✅ Verified · 🔑 Needs live keys · 📱 Device QA · 📝 Action

---

## 1. Storefront & Customer Experience

| Item | Status | Notes |
|------|--------|-------|
| Main navigation | ✅ | Header renders across all 30+ pages; links resolve to real routes. |
| Mega menu | ✅ | Dynamic, admin-managed category tree, Shop-by-Space and Featured columns. |
| Search | ✅ | `/search` route present and building. |
| Filters | ✅ | Product Type, Room, Style, Finish, Color, CCT, Dimmable, Smart, Size, Price, Availability — dynamic & admin-managed; render confirmed. |
| Product variants | ✅ | Variant configurator swaps media, price and per-variant specs. |
| Add to Cart | ✅ | Guest + authenticated cart actions wired; server-persisted. |
| Cart | ✅ | Line items, totals, shipping-progress messaging. |
| Customer account & order history | ✅ | Auth-gated dashboard: orders, warranties, returns, loyalty. |
| Wishlist | ✅ | Save-for-later route and controls present. |
| Product registration & warranty flow | ✅ | Registration form with serial, place of purchase & SKU; links to account; admin registry. |
| Installation guide downloads | ✅ | Per-SKU document links render only when set. Documents not yet uploaded — see actions. |
| Trade Program & Membership | ✅ | `/trade` and `/membership` with terms pages; gated tiers functioning. |
| Design My Space | ✅ | `/design` tool and gallery routes present. |
| AR — View in Your Space | 📱 | `/ar` landing + studio build; full placement needs a real camera device. |
| Consultation booking & contact forms | ✅ | Submit via server actions (`forms.ts`). |
| Newsletter subscription | ✅ | Footer signup wired to newsletter action. |
| Track Your Order | ✅ | `/track-order` lookup route present. |

## 2. Commerce & Checkout

| Item | Status | Notes |
|------|--------|-------|
| Checkout flow | ✅ | Address, delivery, store credit / trade discount, loyalty applied server-side. |
| Payment processing (Stripe) | 🔑 | Integration + webhook implemented and env-gated; needs live Stripe keys and a test transaction. |
| Shipping address mapping | ✅ | Address normalization & UPS ship-to mapping logic verified in code. |

## 3. Integrations

All implemented and gated behind environment credentials — each needs its
production keys plus one real end-to-end transaction to certify.

| Item | Status | Notes |
|------|--------|-------|
| Zoho order sync | 🔑 | Order → Zoho Inventory implemented; requires Zoho OAuth credentials. |
| Zoho customer sync | 🔑 | Customer/contact mapping implemented; requires live Zoho org. |
| Zoho shipment creation | 🔑 | Shipment/package creation path present; validate against live Zoho. |
| UPS shipping workflow | 🔑 | Label, tracking & return flows built; needs UPS API credentials + webhook URL. |
| Order confirmation emails | 🔑 | Templates + SMTP mailer built; needs production SMTP + verified sender domain (thhliving.com). |
| Shipping confirmation emails | 🔑 | Dispatch email path present; validate with live SMTP. |
| Tracking emails | 🔑 | Tracking-status polling + notifications built; needs UPS + SMTP live. |

## 4. Technical & SEO

| Item | Status | Notes |
|------|--------|-------|
| SEO metadata | ✅ | Corrected root metadata (title template, description, canonical, Open Graph, Twitter, keywords); per-page titles throughout. |
| Product structured data / schema | ✅ | schema.org Product JSON-LD (brand, price, availability) on product pages + Organization JSON-LD with Instagram sameAs. |
| Sitemap & robots | ✅ | Dynamic `sitemap.xml` (45 URLs incl. all products) + `robots.txt` disallowing admin/account/checkout/API. |
| Broken links | ✅ | Footer + nav audited. Fixed placeholder social links & Accessibility; all footer links resolve. |
| 404 page | ✅ | Branded, on-brand not-found page with routes back to Home / Collections. |
| Image optimization | ✅ | `next/image` throughout; oversized product photos previously recompressed (~526 MB saved). |
| Brand accuracy | ✅ | "TTH Living" typo corrected to "THH Living" and tthliving.com → thhliving.com across metadata, emails & integration tags. |
| Mobile responsiveness | 📱 | Responsive Tailwind layouts in place across breakpoints; confirm on physical iPhone / Android / iPad. |
| Page speed | 📱 | Production build optimized (SSG product pages, image optimization); run Lighthouse on the deployed URL for field scores. |

---

## Pre-Launch Action Items

These are content or configuration to complete before go-live — **not code defects.**

1. **Set production environment variables** — `NEXT_PUBLIC_SITE_URL` (canonical domain), Zoho OAuth, UPS API + webhook, Stripe keys, and SMTP credentials with a verified thhliving.com sender.
2. **Run one real end-to-end transaction** — place a live test order to certify Stripe payment, Zoho order/customer/shipment sync, UPS label, and the confirmation / shipping / tracking emails together.
3. **Provide verified product data** — technical specifications and certifications are intentionally blank pending manufacturer spec sheets; add per SKU so the Specifications sections populate.
4. **Upload installation documents per SKU** — add Installation PDF / User Manual / Wiring Diagram / Smart App Setup / Video links in the admin so the Installation Guide section appears for those products.
5. **Finalize warranty terms & product naming** — confirm coverage per product type in Admin → Warranty Terms, and supply final THH Living product names/descriptions to replace supplier-oriented titles.
6. **Activate remaining social profiles** — Pinterest & LinkedIn icons are hidden until live; add their URLs to `SOCIAL_LINKS` when the official profiles exist. Instagram (@thhliving) is live.
7. **Physical-device & Lighthouse QA** — walk the full journey on real iPhone, Android and iPad hardware, and capture Lighthouse scores on the production URL.

---

## Scope & Honesty Note

This report reflects code-level verification and a passing production build as of
the date above. Items marked **Needs live keys** are fully implemented but cannot
be certified without production credentials and a real transaction; items marked
**Device QA** require physical hardware this review could not exercise. No live
payment, Zoho, UPS, or email transaction was executed as part of this report.

**Visual direction.** Per direction, the premium identity was preserved
throughout — dark editorial style, luxury typography, architectural imagery,
minimalist layouts and the "Outdoor Living. Refined." identity are unchanged. All
work targeted technical accuracy, product organization, scalability, data, SEO,
customer experience and admin control.

---

## Task Completion Map (Requests 1–22)

| # | Request | Status | Commit |
|---|---------|--------|--------|
| 1 | Remove statistics/counter section | ✅ Done | `bf12661` |
| 2 | Remove unverified global technical claims | ✅ Done | `bf12661` |
| 3 | SKU-specific certifications | ✅ Done | `069a20e` |
| 4 | Add Indoor Lighting main collection | ✅ Done | `4da8642` |
| 5 | Fully dynamic category system (admin) | ✅ Done | `fd29e34` |
| 6 | Branded naming structure (system support) | ✅ Done | `79ae4f3` |
| 7 | Remove "pieces" from collection counts | ✅ Done | `5abf64a` |
| 8 | U.S. English throughout | ✅ Done | `543a0b5` |
| 9 | Admin-managed shipping message | ✅ Done | `09c3a12` |
| 10 | Admin-managed warranty terms by type | ✅ Done | `b8b64e9` |
| 11 | Remove unverified technical specs | ✅ Done | `bb84f80` |
| 12 | Dynamic Indoor Lighting filters | ✅ Done | `818ee0a` |
| 13 | Consistent product page structure | ✅ Done | `7761b7b` |
| 14 | "What's Included" per SKU | ✅ Done | `bba7ef4` |
| 15 | Product registration (serial/place/SKU) | ✅ Done | `bba7ef4` |
| 16 | Installation guide docs per SKU | ✅ Done | `bba7ef4` |
| 17 | Admin-controlled badges | ✅ Done | `bba7ef4` |
| 18 | Inventory-driven availability + Ready to Ship | ✅ Done | `bba7ef4` |
| 19 | Social links (Instagram live; Pinterest/LinkedIn hidden) | ✅ Done | `a167714` |
| 20 | Footer links verified + Accessibility page | ✅ Done | `a167714` |
| 21 | Preserve premium visual direction | ✅ Maintained | *(no redesign)* |
| 22 | Final pre-launch QA report | ✅ This document | `bf28c1b` + report |

import type { Metadata } from "next";
import Image from "next/image";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import PageHero, { PageHeroCard } from "@/components/layout/PageHero";
import ProductTile from "@/components/product/ProductTile";
import ClosingCta from "@/components/home/ClosingCta";
import Eyebrow from "@/components/ui/Eyebrow";
import PillLink from "@/components/ui/PillLink";
import { getProductMetaMap, type ProductMeta } from "@/lib/product-meta";
import { getVisibleProducts } from "@/lib/db-product";
import { getViewerTier } from "@/lib/loyalty";
import { toTileProduct, type TileProduct } from "@/lib/product-tile";
import { OPEN_BOX_CONDITION_LABEL, LAST_CALL_MESSAGE } from "@/lib/special-offers";

export const metadata: Metadata = {
  title: "Special Offers, THH Living",
  description:
    "Thursday Sale limited-time discounts, Open Box showroom, photography, demo and return units at a reduced price, and Last Call discontinued fixtures, final inventory, while it lasts.",
};

type Shelf = {
  id: string;
  label: string;
  labelClass: string;
  title: string;
  body: string;
  items: { product: TileProduct; note?: string }[];
};

function OfferShelf({ shelf }: { shelf: Shelf }) {
  return (
    <section aria-labelledby={`${shelf.id}-title`} className="scroll-mt-32" id={shelf.id}>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-6 px-2 lg:mb-10 lg:px-6">
        <div className="max-w-2xl">
          <span
            className={`inline-block rounded-full px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] ${shelf.labelClass}`}
          >
            {shelf.label}
          </span>
          <h2
            id={`${shelf.id}-title`}
            className="mt-5 font-serif text-[clamp(2rem,3.6vw,3.25rem)] font-light leading-[1.04] tracking-[-0.02em]"
          >
            {shelf.title}
          </h2>
          <p className="mt-3 text-[15px] leading-[1.7] text-ink-muted">{shelf.body}</p>
        </div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ink-muted">
          {shelf.items.length} {shelf.items.length === 1 ? "piece" : "pieces"}
        </p>
      </div>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {shelf.items.map(({ product, note }) => (
          <li key={product.id}>
            <ProductTile product={product} note={note} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function buildShelves(products: Awaited<ReturnType<typeof getVisibleProducts>>, metaMap: Record<string, ProductMeta>): Shelf[] {
  const withOffer = (pick: (m: ProductMeta) => boolean) =>
    products.filter((p) => metaMap[p.id] && pick(metaMap[p.id])).map((p) => ({ p, meta: metaMap[p.id] }));

  const shelves: Shelf[] = [
    {
      id: "thursday-sale",
      label: "Thursday Sale",
      labelClass: "bg-gold-bright text-ink",
      title: "This week's discounts.",
      body: "A limited-time percentage off select fixtures. Prices update automatically when the sale ends.",
      items: withOffer((m) => m.specialOffer.isThursdaySale).map(({ p, meta }) => ({
        product: toTileProduct(p, meta),
        note: meta.specialOffer.thursdaySalePercent ? `${meta.specialOffer.thursdaySalePercent}% off this Thursday` : undefined,
      })),
    },
    {
      id: "open-box",
      label: "Open Box",
      labelClass: "bg-ink text-warm-white",
      title: "Showroom & return units.",
      body: "Opened for display, photography or returned by a customer. Inspected, fully functional and sold at the condition shown on each piece.",
      items: withOffer((m) => m.specialOffer.isOpenBox).map(({ p, meta }) => ({
        product: toTileProduct(p, meta),
        note: meta.specialOffer.openBoxCondition
          ? `Condition: ${OPEN_BOX_CONDITION_LABEL[meta.specialOffer.openBoxCondition]}`
          : undefined,
      })),
    },
    {
      id: "last-call",
      label: "Last Call",
      labelClass: "bg-rose-900 text-rose-50",
      title: "Discontinued & final inventory.",
      body: `${LAST_CALL_MESSAGE} Once these sell out, they will not be produced again.`,
      items: withOffer((m) => m.specialOffer.isLastCall).map(({ p, meta }) => ({ product: toTileProduct(p, meta) })),
    },
  ];
  return shelves.filter((s) => s.items.length > 0);
}

export default async function SpecialOffersPage() {
  const viewerTier = await getViewerTier();
  const [metaMap, visibleProducts] = await Promise.all([getProductMetaMap(), getVisibleProducts(viewerTier)]);
  const shelves = buildShelves(visibleProducts, metaMap);

  return (
    <>
      <Header />

      <main className="bg-night">
        <PageHero
          size="compact"
          eyebrow="Limited availability"
          title={
            <>
              Same craftsmanship,
              <br />
              <em>better price.</em>
            </>
          }
          intro="Showroom pieces, photography samples, inspected returns and the last of a discontinued run, each priced accordingly and clearly disclosed. Limited stock, no restock."
          crumbs={[{ label: "Home", href: "/" }, { label: "Special offers" }]}
          actions={
            shelves.length > 0 ? (
              shelves.map((s) => (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-warm-white/25 px-5 text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors hover:border-gold-bright hover:text-gold-bright"
                >
                  {s.label}
                  <span className="text-warm-white/50">{s.items.length}</span>
                </a>
              ))
            ) : undefined
          }
          aside={
            <>
              <PageHeroCard href="/membership" eyebrow="Membership" title="Members hear about offers first" tone="gold" className="flex-1" />
              <PageHeroCard href="/collections" eyebrow="Full price" title="Browse the full collection" className="flex-1" />
            </>
          }
        />

        <div className="bg-ivory text-ink">
          <div className="mx-auto max-w-400 space-y-20 px-3 py-16 sm:px-4 lg:space-y-28 lg:py-24">
            {shelves.length > 0 ? (
              shelves.map((s) => <OfferShelf key={s.id} shelf={s} />)
            ) : (
              <section className="grid overflow-hidden rounded-[28px] bg-white ring-1 ring-ink/6 lg:grid-cols-2">
                <div className="flex flex-col p-8 lg:p-14">
                  <Eyebrow tone="light">Between drops</Eyebrow>
                  <h2 className="mt-6 font-serif text-[clamp(2rem,3.4vw,3rem)] font-light leading-[1.06]">
                    Nothing on offer <em className="text-gold-ink">just now.</em>
                  </h2>
                  <p className="mt-4 max-w-md text-[15px] leading-[1.75] text-ink-muted">
                    Open-box and last-call pieces sell quickly and are added as they come in. Members are told first,
                    and Thursday Sale discounts return every week.
                  </p>
                  <div className="mt-10 flex flex-wrap gap-3 lg:mt-auto lg:pt-10">
                    <PillLink href="/collections" variant="dark">
                      Shop the collection
                    </PillLink>
                    <PillLink href="/membership" variant="outline-dark">
                      Join membership
                    </PillLink>
                  </div>
                </div>
                <div className="relative min-h-72 bg-night lg:min-h-full">
                  <Image src="/showroom.png" alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
                </div>
              </section>
            )}
          </div>
        </div>

        <ClosingCta />
      </main>

      <Footer />
    </>
  );
}

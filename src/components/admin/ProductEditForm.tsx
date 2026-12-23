"use client";

import { useActionState, useState } from "react";
import { updateProduct, type AdminState } from "@/actions/admin";
import { updateProductTaxonomy } from "@/actions/taxonomy";
import { updateProductFilters } from "@/actions/filters";
import type { FlatCategoryNode } from "@/lib/taxonomy";
import { groupByDepartment } from "@/lib/category-groups";
import type { FilterGroupWithValues } from "@/lib/filters";
import ImageUploadField from "@/components/admin/ImageUploadField";
import MultiImageUploadField from "@/components/admin/MultiImageUploadField";
import DocumentUploadField from "@/components/admin/DocumentUploadField";
import ProductArFields from "@/components/admin/ProductArFields";
import VariantEditor from "@/components/admin/VariantEditor";
import { TIER_ORDER, TIER_META } from "@/lib/loyalty-constants";

type ProductData = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  price: number;
  comparePrice: number | null;
  stock: number;
  sku: string | null;
  image: string;
  gallery: string[];
  isNew: boolean;
  bestSeller: boolean;
  isFeatured: boolean;
  isPremium: boolean;
  isProfessional: boolean;
  availability: string;
  /** yyyy-mm-dd for <input type="date">, "" when unset. */
  shipsByDate: string;
  whatsIncluded: string[];
  keyFeatures: string[];
  specs: { label: string; value: string }[];
  finishes: { name: string; color: string; image?: string; description?: string }[];
  sizes: {
    name: string;
    price?: number;
    priceDelta?: number;
    comparePrice?: number;
    sku?: string;
    stock?: number;
    image?: string;
    description?: string;
    attrs?: { label: string; value: string }[];
  }[];
  variantLabel: string | null;
  variantCategory: string | null;
  isCertified: boolean;
  story: { title: string; body: string; image: string; buttonLabel?: string; buttonHref?: string } | null;
  showWarrantyBadge: boolean;
  showShippingBadge: boolean;
  showCheckoutBadge: boolean;
  installPdfUrl: string | null;
  userManualUrl: string | null;
  wiringDiagramUrl: string | null;
  smartSetupUrl: string | null;
  videoInstallUrl: string | null;
  arModelUrl: string | null;
  arPlacement: string | null;
  isOpenBox: boolean;
  openBoxCondition: string | null;
  isLastCall: boolean;
  specialOfferNote: string | null;
  isThursdaySale: boolean;
  thursdaySalePercent: number | null;
  thursdaySaleOriginalPrice: number | null;
  freeShippingEligible: boolean;
  giftWithPurchaseEnabled: boolean;
  giftProductId: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  imageAltText: string | null;
  canonicalUrl: string | null;
  earlyAccess: boolean;
  minTier: string | null;
};

const OPEN_BOX_CONDITION_OPTIONS: { value: string; label: string }[] = [
  { value: "LIKE_NEW", label: "Like New" },
  { value: "EXCELLENT", label: "Excellent" },
  { value: "GOOD", label: "Good" },
];

const AVAILABILITY_OPTIONS: { value: string; label: string }[] = [
  { value: "IN_STOCK", label: "In Stock" },
  { value: "LOW_STOCK", label: "Low Stock" },
  { value: "OUT_OF_STOCK", label: "Out of Stock" },
  { value: "PRE_ORDER", label: "Pre-Order" },
  { value: "COMING_SOON", label: "Coming Soon" },
  { value: "BACKORDERED", label: "Backordered" },
];

type TaxonOption = { id: string; name: string };

const fieldCls =
  "w-full border border-stone-200 bg-white px-4 py-3 text-[14px] text-stone-900 placeholder:text-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-700/20 focus:border-amber-700 transition-colors";
const labelCls =
  "text-[11px] tracking-[0.2em] uppercase font-semibold text-stone-500 block mb-2";
const checkboxRowCls =
  "flex items-center gap-2.5 text-[13px] text-stone-700 py-1.5";

export default function ProductEditForm({
  product,
  categoryOptions,
  spaceOptions,
  collectionOptions,
  styleOptions,
  filterGroups,
  selected,
  giftProductOptions,
}: {
  product: ProductData;
  categoryOptions: FlatCategoryNode[];
  spaceOptions: TaxonOption[];
  collectionOptions: TaxonOption[];
  styleOptions: TaxonOption[];
  filterGroups: FilterGroupWithValues[];
  selected: { categoryIds: string[]; spaceIds: string[]; collectionIds: string[]; styleIds: string[]; filterValueIds: string[] };
  giftProductOptions: TaxonOption[];
}) {
  async function combinedAction(prev: AdminState, formData: FormData): Promise<AdminState> {
    const scalarResult = await updateProduct(product.id, prev, formData);
    if (scalarResult?.error) return scalarResult;

    const taxResult = await updateProductTaxonomy(product.id, {
      categoryIds: formData.getAll("categoryIds") as string[],
      spaceIds: formData.getAll("spaceIds") as string[],
      collectionIds: formData.getAll("collectionIds") as string[],
      styleIds: formData.getAll("styleIds") as string[],
    });
    if (taxResult?.error) return { error: taxResult.error };

    const filterResult = await updateProductFilters(
      product.id,
      formData.getAll("filterValueIds") as string[]
    );
    if (filterResult?.error) return { error: filterResult.error };
    return { ok: true };
  }

  const [state, formAction, pending] = useActionState<AdminState, FormData>(
    combinedAction,
    undefined
  );
  const [openBoxChecked, setOpenBoxChecked] = useState(product.isOpenBox);
  const [priceVal, setPriceVal] = useState(String(product.price));
  const [stockVal, setStockVal] = useState(String(product.stock));
  const [thursdaySaleChecked, setThursdaySaleChecked] = useState(product.isThursdaySale);
  const [thursdaySalePercentVal, setThursdaySalePercentVal] = useState(
    String(product.thursdaySalePercent ?? 20)
  );
  const [giftEnabled, setGiftEnabled] = useState(product.giftWithPurchaseEnabled);
  const [earlyAccessChecked, setEarlyAccessChecked] = useState(product.earlyAccess);

  // Mirrors the server's own computation (see updateProduct), for a live
  // "$X -> $Y" preview only, the save action always recomputes authoritatively.
  const thursdaySaleBaseline = product.thursdaySaleOriginalPrice ?? (Number(priceVal) || product.price);
  const thursdaySalePreview =
    thursdaySaleChecked && Number(thursdaySalePercentVal) > 0
      ? Math.round(thursdaySaleBaseline * (1 - Number(thursdaySalePercentVal) / 100) * 100) / 100
      : null;

  return (
    <form action={formAction} className="max-w-[560px] flex flex-col gap-6">
      {state?.ok && (
        <p className="text-[13px] font-medium text-emerald-700 border border-emerald-200 bg-emerald-50 px-4 py-3 rounded-lg">
          Saved successfully.
        </p>
      )}
      {state?.error && (
        <p className="text-[13px] font-medium text-red-600 border border-red-200 bg-red-50 px-4 py-3 rounded-lg">
          {state.error}
        </p>
      )}

      <div>
        <label htmlFor="name" className={labelCls}>Name</label>
        <input id="name" name="name" defaultValue={product.name} required className={fieldCls} />
      </div>

      <div>
        <label htmlFor="description" className={labelCls}>Description</label>
        <textarea id="description" name="description" rows={4} defaultValue={product.description ?? ""} className={`${fieldCls} resize-none`} />
      </div>

      <div className="border-t border-stone-100 pt-6">
        <p className="text-[12px] tracking-[0.16em] uppercase font-semibold text-stone-700 mb-1">Product Photos</p>
        <p className="text-[12px] text-stone-400 mb-4">
          Replaces the Overview photo and gallery shown on this product&apos;s page, in listing cards,
          and in Google&apos;s structured data. Each size/wattage variant&apos;s own photo (e.g. the
          12&Prime;/16&Prime;/18&Prime; options) isn&apos;t covered here, those stay fixed per variant.
        </p>
        <div className="space-y-5">
          <ImageUploadField
            name="image"
            label="Main Image"
            defaultValue={product.image}
            prefix="product"
            hint="The primary photo shown everywhere this product appears. JPG, PNG or WEBP, up to 20 MB."
          />
          <MultiImageUploadField
            name="gallery"
            label="Gallery Images"
            defaultValues={product.gallery}
            prefix="product"
            hint="Additional photos shown on the product page. Select multiple files at once, or add more one at a time."
          />
        </div>
      </div>

      <div className="border-t border-stone-100 pt-6">
        <p className="text-[12px] tracking-[0.16em] uppercase font-semibold text-stone-700 mb-1">SEO</p>
        <p className="text-[12px] text-stone-400 mb-4">
          Overrides the storefront page&apos;s browser-tab title and search-result snippet for this
          product. Leave blank to fall back to the product name and description.
        </p>
        <div className="space-y-4">
          <div>
            <label className={labelCls}>URL Slug</label>
            <input
              value={product.slug}
              disabled
              readOnly
              className={`${fieldCls} disabled:opacity-60 disabled:cursor-not-allowed`}
            />
            <p className="mt-1.5 text-[11px] text-stone-400">
              Not editable here, changing it would break indexed links and existing backlinks.
            </p>
          </div>
          <div>
            <label htmlFor="seoTitle" className={labelCls}>SEO Title</label>
            <input
              id="seoTitle"
              name="seoTitle"
              defaultValue={product.seoTitle ?? ""}
              placeholder={`${product.name}, THH Living`}
              maxLength={70}
              className={fieldCls}
            />
            <p className="mt-1.5 text-[11px] text-stone-400">Around 50–60 characters shows best in search results.</p>
          </div>
          <div>
            <label htmlFor="seoDescription" className={labelCls}>SEO Description</label>
            <textarea
              id="seoDescription"
              name="seoDescription"
              rows={2}
              defaultValue={product.seoDescription ?? ""}
              maxLength={200}
              className={`${fieldCls} resize-none`}
            />
            <p className="mt-1.5 text-[11px] text-stone-400">Around 150–160 characters shows best in search results.</p>
          </div>
          <div>
            <label htmlFor="imageAltText" className={labelCls}>Product Image ALT Text</label>
            <input
              id="imageAltText"
              name="imageAltText"
              defaultValue={product.imageAltText ?? ""}
              placeholder={product.name}
              maxLength={125}
              className={fieldCls}
            />
            <p className="mt-1.5 text-[11px] text-stone-400">
              Describes the main image and gallery to screen readers and Google Images. Leave blank to use the product name.
            </p>
          </div>
          <div>
            <label htmlFor="canonicalUrl" className={labelCls}>Canonical URL</label>
            <input
              id="canonicalUrl"
              name="canonicalUrl"
              type="url"
              defaultValue={product.canonicalUrl ?? ""}
              placeholder={`https://thhliving.com/products/${product.slug}`}
              className={fieldCls}
            />
            <p className="mt-1.5 text-[11px] text-stone-400">
              Only set this if this product is a duplicate of another URL. Leave blank to use this product&apos;s own page.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label htmlFor="price" className={labelCls}>Price ($)</label>
          <input
            id="price"
            name="price"
            type="number"
            step="0.01"
            value={priceVal}
            onChange={(e) => setPriceVal(e.target.value)}
            disabled={thursdaySaleChecked}
            required
            className={`${fieldCls} disabled:opacity-60 disabled:cursor-not-allowed`}
          />
          {thursdaySaleChecked && (
            <p className="mt-1.5 text-[11px] text-stone-400">Computed from the Thursday Sale percent below.</p>
          )}
        </div>
        <div>
          <label htmlFor="comparePrice" className={labelCls}>Compare ($)</label>
          <input id="comparePrice" name="comparePrice" type="number" step="0.01" defaultValue={product.comparePrice ?? ""} disabled={thursdaySaleChecked} className={`${fieldCls} disabled:opacity-60 disabled:cursor-not-allowed`} />
        </div>
        <div>
          <label htmlFor="stock" className={labelCls}>Stock</label>
          <input id="stock" name="stock" type="number" value={stockVal} onChange={(e) => setStockVal(e.target.value)} className={fieldCls} />
        </div>
      </div>

      <div>
        <label htmlFor="sku" className={labelCls}>SKU (matches this to a Zoho Inventory item)</label>
        <input id="sku" name="sku" defaultValue={product.sku ?? ""} placeholder="e.g. THH-WS-001" className={fieldCls} />
      </div>

      <div className="border-t border-stone-100 pt-6">
        <p className="text-[12px] tracking-[0.16em] uppercase font-semibold text-stone-700 mb-3">Categories</p>
        {categoryOptions.length === 0 ? (
          <p className="text-[12px] text-stone-400">No categories yet, create some under Catalog → Categories.</p>
        ) : (
          // Grouped by department in a fixed-height scroll box, so every
          // heading (Indoor Lighting, Kitchen & Bath, …) stays visible as a
          // landmark while scrolling, instead of a single flat list where a
          // department added later sat below the fold with nothing to show
          // it existed at all.
          <div className="max-h-80 overflow-y-auto border border-stone-100 rounded-lg divide-y divide-stone-100">
            {groupByDepartment(categoryOptions).map((group) => (
              <div key={group.root.id} className="p-4">
                <label className={`${checkboxRowCls} mb-1`}>
                  <input
                    type="checkbox"
                    name="categoryIds"
                    value={group.root.id}
                    defaultChecked={selected.categoryIds.includes(group.root.id)}
                    className="accent-amber-700 w-4 h-4 shrink-0"
                  />
                  <span className="font-semibold">{group.root.name}</span>
                </label>
                {group.children.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 pl-6">
                    {group.children.map((c) => (
                      <label key={c.id} className={checkboxRowCls}>
                        <input
                          type="checkbox"
                          name="categoryIds"
                          value={c.id}
                          defaultChecked={selected.categoryIds.includes(c.id)}
                          className="accent-amber-700 w-4 h-4 shrink-0"
                        />
                        {c.name}
                      </label>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-stone-100 pt-6">
        <p className="text-[12px] tracking-[0.16em] uppercase font-semibold text-stone-700 mb-3">Shop by Space</p>
        {spaceOptions.length === 0 ? (
          <p className="text-[12px] text-stone-400">No spaces yet, create some under Catalog → Shop by Space.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 border border-stone-100 rounded-lg p-4">
            {spaceOptions.map((s) => (
              <label key={s.id} className={checkboxRowCls}>
                <input type="checkbox" name="spaceIds" value={s.id} defaultChecked={selected.spaceIds.includes(s.id)} className="accent-amber-700 w-4 h-4 shrink-0" />
                {s.name}
              </label>
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-stone-100 pt-6">
        <p className="text-[12px] tracking-[0.16em] uppercase font-semibold text-stone-700 mb-3">Collections</p>
        {collectionOptions.length === 0 ? (
          <p className="text-[12px] text-stone-400">No collections yet, create some under Catalog → Collections.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 border border-stone-100 rounded-lg p-4">
            {collectionOptions.map((c) => (
              <label key={c.id} className={checkboxRowCls}>
                <input type="checkbox" name="collectionIds" value={c.id} defaultChecked={selected.collectionIds.includes(c.id)} className="accent-amber-700 w-4 h-4 shrink-0" />
                {c.name}
              </label>
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-stone-100 pt-6">
        <p className="text-[12px] tracking-[0.16em] uppercase font-semibold text-stone-700 mb-3">Styles</p>
        {styleOptions.length === 0 ? (
          <p className="text-[12px] text-stone-400">No styles yet, create some under Catalog → Styles.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 border border-stone-100 rounded-lg p-4">
            {styleOptions.map((s) => (
              <label key={s.id} className={checkboxRowCls}>
                <input type="checkbox" name="styleIds" value={s.id} defaultChecked={selected.styleIds.includes(s.id)} className="accent-amber-700 w-4 h-4 shrink-0" />
                {s.name}
              </label>
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-stone-100 pt-6">
        <p className="text-[12px] tracking-[0.16em] uppercase font-semibold text-stone-700 mb-1">Product Filters</p>
        <p className="text-[12px] text-stone-400 mb-3">
          Assign attribute values for the storefront filter bar. Only set values that come from
          verified product data, leave anything unknown unchecked.
        </p>
        {filterGroups.length === 0 ? (
          <p className="text-[12px] text-stone-400">No filters yet, create some under Catalog → Product Filters.</p>
        ) : (
          <div className="space-y-4">
            {filterGroups.map((g) => (
              <div key={g.id} className="border border-stone-100 rounded-lg p-4">
                <p className="text-[11px] tracking-[0.14em] uppercase font-semibold text-stone-500 mb-2.5">
                  {g.name}
                  {!g.active && <span className="ml-2 text-stone-300 normal-case tracking-normal">(disabled)</span>}
                </p>
                {g.values.length === 0 ? (
                  <p className="text-[12px] text-stone-300">No options.</p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6">
                    {g.values.map((v) => (
                      <label key={v.id} className={checkboxRowCls}>
                        <input type="checkbox" name="filterValueIds" value={v.id} defaultChecked={selected.filterValueIds.includes(v.id)} className="accent-amber-700 w-4 h-4 shrink-0" />
                        {v.name}
                      </label>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-stone-100 pt-6">
        <p className="text-[12px] tracking-[0.16em] uppercase font-semibold text-stone-700 mb-1">Availability &amp; Badges</p>
        <p className="text-[12px] text-stone-400 mb-4">
          Availability drives the storefront status and the &ldquo;Ready to Ship&rdquo; indicator (shown only
          when In Stock). Badges are shown exactly as set here, nothing is auto-applied.
        </p>
        <div className="mb-4 grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg">
          <div>
            <label htmlFor="availability" className={labelCls}>Availability Status</label>
            <select id="availability" name="availability" defaultValue={product.availability} className={fieldCls}>
              {AVAILABILITY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="shipsByDate" className={labelCls}>Ships By (optional)</label>
            <input
              id="shipsByDate"
              name="shipsByDate"
              type="date"
              defaultValue={product.shipsByDate}
              className={fieldCls}
            />
            <p className="mt-1.5 text-[11px] text-stone-400">
              Shown to customers as &ldquo;Ships by 07.27.26&rdquo; beside the stock status.
              Leave blank to hide it. A past date hides itself automatically, so it never
              shows an out-of-date promise.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          {[
            { name: "isNew", label: "New", checked: product.isNew },
            { name: "bestSeller", label: "Best Seller", checked: product.bestSeller },
            { name: "isFeatured", label: "Show on Homepage", checked: product.isFeatured },
            { name: "isPremium", label: "Premium Collection", checked: product.isPremium },
            { name: "isProfessional", label: "Professional Series", checked: product.isProfessional },
          ].map((b) => (
            <label key={b.name} className="flex items-center gap-3 cursor-pointer bg-white border border-stone-200 rounded-lg px-4 py-3 hover:border-stone-300 transition-colors">
              <input type="checkbox" name={b.name} defaultChecked={b.checked} className="accent-amber-700 w-4 h-4" />
              <span className="text-[12px] tracking-[0.08em] uppercase font-semibold text-stone-600">{b.label}</span>
            </label>
          ))}
        </div>
        <p className="mt-3 text-[12px] text-stone-400">
          <span className="font-semibold text-stone-500">Show on Homepage</span> adds this product
          to the homepage grid. Best Sellers appear there automatically, so this is for putting a
          product on the homepage that isn&apos;t one. The homepage shows up to 8.
        </p>
      </div>

      <div className="border-t border-stone-100 pt-6">
        <p className="text-[12px] tracking-[0.16em] uppercase font-semibold text-stone-700 mb-1">Shipping</p>
        <p className="text-[12px] text-stone-400 mb-4">
          When enabled, this product always ships free at checkout, whatever the order
          total. In a mixed cart, only this product&apos;s share is free, the normal rate
          calculation still applies to the rest. Leave this off for oversized and
          freight/LTL items unless you specifically want to offer them free shipping.
        </p>
        <label className="flex items-center gap-3 cursor-pointer bg-white border border-stone-200 rounded-lg px-4 py-3 hover:border-stone-300 transition-colors w-fit">
          <input
            type="checkbox"
            name="freeShippingEligible"
            defaultChecked={product.freeShippingEligible}
            className="accent-amber-700 w-4 h-4"
          />
          <span className="text-[12px] tracking-[0.08em] uppercase font-semibold text-stone-600">
            Free Shipping Eligible
          </span>
        </label>
      </div>

      <div className="border-t border-stone-100 pt-6">
        <p className="text-[12px] tracking-[0.16em] uppercase font-semibold text-stone-700 mb-1">Trust Badges</p>
        <p className="text-[12px] text-stone-400 mb-4">
          Controls which icon badges show on this product&apos;s page. Uncheck any that don&apos;t
          apply, none are required. ETL Certified only shows the badge for this exact SKU, check it
          only when confirmed by a real manufacturer certification.
        </p>
        <div className="flex flex-wrap gap-3">
          {[
            { name: "showWarrantyBadge", label: "Warranty", checked: product.showWarrantyBadge },
            { name: "showShippingBadge", label: "Shipping", checked: product.showShippingBadge },
            { name: "showCheckoutBadge", label: "Secure Checkout", checked: product.showCheckoutBadge },
            { name: "isCertified", label: "ETL Certified", checked: product.isCertified },
          ].map((b) => (
            <label key={b.name} className="flex items-center gap-3 cursor-pointer bg-white border border-stone-200 rounded-lg px-4 py-3 hover:border-stone-300 transition-colors">
              <input type="checkbox" name={b.name} defaultChecked={b.checked} className="accent-amber-700 w-4 h-4" />
              <span className="text-[12px] tracking-[0.08em] uppercase font-semibold text-stone-600">{b.label}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="border-t border-stone-100 pt-6">
        <p className="text-[12px] tracking-[0.16em] uppercase font-semibold text-stone-700 mb-1">Gift With Purchase</p>
        <p className="text-[12px] text-stone-400 mb-4">
          When enabled, buying this product automatically includes the chosen gift free
          (a $0 line on the order), shown to the customer on the cart and checkout pages
          before they buy. Not tied to any day, turn it on and off whenever you want to
          run a promotion (e.g. a Thursday special).
        </p>
        <label className="flex items-center gap-3 cursor-pointer bg-white border border-stone-200 rounded-lg px-4 py-3 hover:border-stone-300 transition-colors w-fit mb-4">
          <input
            type="checkbox"
            name="giftWithPurchaseEnabled"
            checked={giftEnabled}
            onChange={(e) => setGiftEnabled(e.target.checked)}
            className="accent-amber-700 w-4 h-4"
          />
          <span className="text-[12px] tracking-[0.08em] uppercase font-semibold text-stone-600">
            Enable Gift With Purchase
          </span>
        </label>
        {giftEnabled && (
          <div className="max-w-sm">
            <label htmlFor="giftProductId" className={labelCls}>Gift Product</label>
            <select
              id="giftProductId"
              name="giftProductId"
              required={giftEnabled}
              defaultValue={product.giftProductId ?? ""}
              className={`${fieldCls} cursor-pointer`}
            >
              <option value="" disabled>Select the free gift…</option>
              {giftProductOptions.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="border-t border-stone-100 pt-6">
        <p className="text-[12px] tracking-[0.16em] uppercase font-semibold text-stone-700 mb-1">Special Offers</p>
        <p className="text-[12px] text-stone-400 mb-4">
          Selecting any option automatically lists this product under its section on the storefront
          Special Offers page. Open Box &amp; Last Call use the <strong>Price</strong>/<strong>Compare</strong> fields
          above, Thursday Sale computes its own price from the percent below.
        </p>
        <div className="flex flex-wrap gap-3 mb-4">
          <label className="flex items-center gap-3 cursor-pointer bg-white border border-stone-200 rounded-lg px-4 py-3 hover:border-stone-300 transition-colors">
            <input
              type="checkbox"
              name="isOpenBox"
              defaultChecked={product.isOpenBox}
              onChange={(e) => setOpenBoxChecked(e.target.checked)}
              className="accent-amber-700 w-4 h-4"
            />
            <span className="text-[12px] tracking-[0.08em] uppercase font-semibold text-stone-600">Open Box</span>
          </label>
          <label className="flex items-center gap-3 cursor-pointer bg-white border border-stone-200 rounded-lg px-4 py-3 hover:border-stone-300 transition-colors">
            <input type="checkbox" name="isLastCall" defaultChecked={product.isLastCall} className="accent-amber-700 w-4 h-4" />
            <span className="text-[12px] tracking-[0.08em] uppercase font-semibold text-stone-600">Last Call</span>
          </label>
          <label className="flex items-center gap-3 cursor-pointer bg-white border border-stone-200 rounded-lg px-4 py-3 hover:border-stone-300 transition-colors">
            <input
              type="checkbox"
              name="isThursdaySale"
              checked={thursdaySaleChecked}
              onChange={(e) => setThursdaySaleChecked(e.target.checked)}
              className="accent-amber-700 w-4 h-4"
            />
            <span className="text-[12px] tracking-[0.08em] uppercase font-semibold text-stone-600">Thursday Sale</span>
          </label>
        </div>

        {openBoxChecked && (
          <div className="mb-5 bg-amber-50/60 border border-amber-100 rounded-lg p-4">
            <p className="text-[11px] tracking-[0.14em] uppercase font-semibold text-amber-800 mb-3">
              Open Box, Quick Edit
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <div>
                <label htmlFor="openBoxCondition" className={labelCls}>Condition</label>
                <select
                  id="openBoxCondition"
                  name="openBoxCondition"
                  defaultValue={product.openBoxCondition ?? "LIKE_NEW"}
                  className={fieldCls}
                >
                  {OPEN_BOX_CONDITION_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="openBoxQty" className={labelCls}>Quantity Available</label>
                <input
                  id="openBoxQty"
                  type="number"
                  value={stockVal}
                  onChange={(e) => setStockVal(e.target.value)}
                  className={fieldCls}
                />
              </div>
            </div>
            <div>
              <label htmlFor="openBoxPrice" className={labelCls}>Open Box Price ($)</label>
              <input
                id="openBoxPrice"
                type="number"
                step="0.01"
                value={priceVal}
                onChange={(e) => setPriceVal(e.target.value)}
                disabled={thursdaySaleChecked}
                className={`${fieldCls} disabled:opacity-60 disabled:cursor-not-allowed`}
              />
            </div>
            <p className="mt-2 text-[11px] text-amber-700/80">
              Quantity and price here are the same Stock/Price fields above, edit either copy.
            </p>
          </div>
        )}

        {thursdaySaleChecked && (
          <div className="mb-5 bg-amber-50/60 border border-amber-100 rounded-lg p-4">
            <p className="text-[11px] tracking-[0.14em] uppercase font-semibold text-amber-800 mb-3">
              Thursday Sale, Discount
            </p>
            <div className="max-w-40">
              <label htmlFor="thursdaySalePercent" className={labelCls}>% Off</label>
              <input
                id="thursdaySalePercent"
                name="thursdaySalePercent"
                type="number"
                min={1}
                max={90}
                value={thursdaySalePercentVal}
                onChange={(e) => setThursdaySalePercentVal(e.target.value)}
                className={fieldCls}
              />
            </div>
            {thursdaySalePreview != null && (
              <p className="mt-2 text-[12px] text-amber-800">
                ${thursdaySaleBaseline.toFixed(2)} → <strong>${thursdaySalePreview.toFixed(2)}</strong> on save
              </p>
            )}
          </div>
        )}

        <div>
          <label htmlFor="specialOfferNote" className={labelCls}>Short Note</label>
          <textarea
            id="specialOfferNote"
            name="specialOfferNote"
            rows={2}
            defaultValue={product.specialOfferNote ?? ""}
            placeholder="e.g. Showroom display unit, minor handling marks on base."
            className={`${fieldCls} resize-none`}
          />
          <p className="mt-1.5 text-[11px] text-stone-400">
            Shown to customers on the product page, explain why it&apos;s discounted (Open Box), that
            it&apos;s final inventory (Last Call), or the offer terms (Thursday Sale).
          </p>
        </div>
      </div>

      <div className="border-t border-stone-100 pt-6">
        <p className="text-[12px] tracking-[0.16em] uppercase font-semibold text-stone-700 mb-1">Early Access</p>
        <p className="text-[12px] text-stone-400 mb-4">
          While on, this product is completely hidden from customers below the selected
          membership tier, not in collections, search, or even by direct link, so it can be
          uploaded and reviewed before anyone below that tier knows it exists. Turn it off
          (&ldquo;Publish&rdquo;) whenever you&apos;re ready to make it public.
        </p>
        <label className="flex items-center gap-3 cursor-pointer bg-white border border-stone-200 rounded-lg px-4 py-3 hover:border-stone-300 transition-colors w-fit">
          <input
            type="checkbox"
            name="earlyAccess"
            checked={earlyAccessChecked}
            onChange={(e) => setEarlyAccessChecked(e.target.checked)}
            className="accent-amber-700 w-4 h-4"
          />
          <span className="text-[12px] tracking-[0.08em] uppercase font-semibold text-stone-600">
            Early Access (hidden from lower tiers)
          </span>
        </label>

        {earlyAccessChecked && (
          <div className="mt-4 max-w-72">
            <label htmlFor="minTier" className={labelCls}>Visible Starting At</label>
            <select id="minTier" name="minTier" defaultValue={product.minTier ?? "ELITE"} className={fieldCls}>
              {TIER_ORDER.filter((t) => t !== "MEMBER").map((t) => (
                <option key={t} value={t}>{TIER_META[t].label}</option>
              ))}
            </select>
            <p className="mt-1.5 text-[11px] text-stone-400">
              This tier and above can see and buy it now. Everyone else sees nothing until
              you turn Early Access off.
            </p>
          </div>
        )}
      </div>

      <div className="border-t border-stone-100 pt-6">
        <label htmlFor="whatsIncluded" className="text-[12px] tracking-[0.16em] uppercase font-semibold text-stone-700 block mb-1">What&apos;s Included</label>
        <p className="text-[12px] text-stone-400 mb-3">One item per line, shown as the &ldquo;What&apos;s Included&rdquo; list on the product page.</p>
        <textarea
          id="whatsIncluded"
          name="whatsIncluded"
          rows={5}
          defaultValue={product.whatsIncluded.join("\n")}
          placeholder={"1 × THH Living Light Fixture\nMounting Hardware\nInstallation Instructions\nWarranty Information"}
          className={`${fieldCls} resize-none`}
        />
      </div>

      <div className="border-t border-stone-100 pt-6">
        <label htmlFor="keyFeatures" className="text-[12px] tracking-[0.16em] uppercase font-semibold text-stone-700 block mb-1">Key Features</label>
        <p className="text-[12px] text-stone-400 mb-3">
          One bullet per line, shown as the &ldquo;Key Features&rdquo; list on the product page.
          Describe real, verified attributes only, never invented technical numbers.
        </p>
        <textarea
          id="keyFeatures"
          name="keyFeatures"
          rows={5}
          defaultValue={product.keyFeatures.join("\n")}
          placeholder={"Hand-poured bubble glass diffuser for a soft, scattered glow\nIntegrated LED light engine, no bulbs to replace\nDie-cast aluminum housing built for exterior use"}
          className={`${fieldCls} resize-none`}
        />
      </div>

      <div className="border-t border-stone-100 pt-6">
        <label htmlFor="specs" className="text-[12px] tracking-[0.16em] uppercase font-semibold text-stone-700 block mb-1">Technical Specifications</label>
        <p className="text-[12px] text-stone-400 mb-3">
          One per line, formatted as <span className="font-mono">Label: Value</span> (e.g.{" "}
          <span className="font-mono">Wattage: 12W · 800 lm</span>). Shown as the &ldquo;Technical
          Specifications&rdquo; table on the product page. Only enter values confirmed by a real
          manufacturer spec sheet, never an estimate.
        </p>
        <textarea
          id="specs"
          name="specs"
          rows={6}
          defaultValue={product.specs.map((s) => `${s.label}: ${s.value}`).join("\n")}
          placeholder={"Material: Aluminum + Bubble Glass\nFinish: Matte Black\nLight Source: Integrated LED\nWattage: 12W · 800 lm\nColor Temp: 3000K Warm White\nRating: ETL · Wet Location"}
          className={`${fieldCls} resize-none`}
        />
      </div>

      <div className="border-t border-stone-100 pt-6">
        <p className="text-[12px] tracking-[0.16em] uppercase font-semibold text-stone-700 mb-1">Color Variants</p>
        <p className="text-[12px] text-stone-400 mb-3">
          Shown as the finish swatches on the product page. Add a photo and/or description to swap
          the main photo and copy whenever a customer selects that color.
        </p>
        <VariantEditor name="colors" mode="color" defaultValue={product.finishes} imagePrefix="product-color" />
      </div>

      <div className="border-t border-stone-100 pt-6">
        <p className="text-[12px] tracking-[0.16em] uppercase font-semibold text-stone-700 mb-1">Options / Variants</p>
        <p className="text-[12px] text-stone-400 mb-3">
          The selectable buttons on the product page. Give each option its own specification
          fields (Length, Gauge, Watts, Voltage, …) and the customer sees exactly what they&apos;re
          picking, e.g. <span className="font-mono">100 ft — 12/2 — 300W Max</span>. Price, SKU,
          stock, photo and description can all differ per option.
        </p>
        <div className="mb-4 sm:max-w-[340px]">
          <label htmlFor="variantLabel" className={labelCls}>Selector Heading</label>
          <input
            id="variantLabel"
            name="variantLabel"
            defaultValue={product.variantLabel ?? ""}
            placeholder="Select Cable Length"
            className={fieldCls}
          />
          <p className="mt-1 text-[11px] text-stone-400">
            Shown above the buttons. Defaults to &ldquo;Option&rdquo;.
          </p>
        </div>
        <VariantEditor
          name="sizes"
          mode="size"
          defaultValue={product.sizes.map((s) => ({
            ...s,
            price: s.price != null ? String(s.price) : undefined,
            priceDelta: s.priceDelta != null ? String(s.priceDelta) : undefined,
            comparePrice: s.comparePrice != null ? String(s.comparePrice) : undefined,
            stock: s.stock != null ? String(s.stock) : undefined,
          }))}
          imagePrefix="product-size"
          category={product.variantCategory}
        />
      </div>

      <div className="border-t border-stone-100 pt-6">
        <p className="text-[12px] tracking-[0.16em] uppercase font-semibold text-stone-700 mb-1">Story Section</p>
        <p className="text-[12px] text-stone-400 mb-4">
          The full-width dark editorial section shown below the product photos. Leave every field
          blank to keep the catalog&apos;s existing story (if any) as-is.
        </p>
        <div className="space-y-4">
          <div>
            <label htmlFor="storyTitle" className={labelCls}>Heading</label>
            <input
              id="storyTitle"
              name="storyTitle"
              defaultValue={product.story?.title ?? ""}
              placeholder="Light Caught in Glass"
              className={fieldCls}
            />
          </div>
          <div>
            <label htmlFor="storyBody" className={labelCls}>Body Text</label>
            <textarea
              id="storyBody"
              name="storyBody"
              rows={4}
              defaultValue={product.story?.body ?? ""}
              className={`${fieldCls} resize-none`}
            />
          </div>
          <ImageUploadField
            name="storyImage"
            label="Story Image"
            defaultValue={product.story?.image}
            prefix="product-story"
            hint="Shown large, right side of the story section. JPG, PNG or WEBP, up to 20 MB."
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="storyButtonLabel" className={labelCls}>Button Label</label>
              <input
                id="storyButtonLabel"
                name="storyButtonLabel"
                defaultValue={product.story?.buttonLabel ?? ""}
                placeholder="Contact Us"
                className={fieldCls}
              />
            </div>
            <div>
              <label htmlFor="storyButtonHref" className={labelCls}>Button Link</label>
              <input
                id="storyButtonHref"
                name="storyButtonHref"
                defaultValue={product.story?.buttonHref ?? ""}
                placeholder="/contact"
                className={fieldCls}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-stone-100 pt-6">
        <p className="text-[12px] tracking-[0.16em] uppercase font-semibold text-stone-700 mb-1">Installation &amp; Support Documents</p>
        <p className="text-[12px] text-stone-400 mb-4">
          Per-SKU documents. Only the ones you upload appear on the product page, never a generic
          guide shared across products.
        </p>
        <div className="grid grid-cols-1 gap-6">
          <DocumentUploadField
            name="installPdfUrl"
            label="Installation PDF"
            defaultValue={product.installPdfUrl}
            prefix="product-doc"
          />
          <DocumentUploadField
            name="userManualUrl"
            label="User Manual"
            defaultValue={product.userManualUrl}
            prefix="product-doc"
          />
          <DocumentUploadField
            name="wiringDiagramUrl"
            label="Wiring Diagram"
            defaultValue={product.wiringDiagramUrl}
            prefix="product-doc"
          />
          <DocumentUploadField
            name="smartSetupUrl"
            label="Smart App Setup Guide"
            defaultValue={product.smartSetupUrl}
            prefix="product-doc"
          />
          <div>
            <label htmlFor="videoInstallUrl" className={labelCls}>Video Installation Link</label>
            <input id="videoInstallUrl" name="videoInstallUrl" defaultValue={product.videoInstallUrl ?? ""} placeholder="https://youtube.com/…" className={fieldCls} />
            <p className="mt-1.5 text-[11px] text-stone-400">A hosted video link (YouTube, Vimeo, etc.), not a file upload.</p>
          </div>
        </div>
      </div>

      <ProductArFields defaultUrl={product.arModelUrl} defaultPlacement={product.arPlacement} />

      <button
        type="submit"
        disabled={pending}
        className="bg-stone-900 text-white text-[11px] tracking-[0.3em] uppercase font-semibold px-10 py-4 rounded-lg hover:bg-amber-700 transition-colors w-fit disabled:opacity-60"
      >
        {pending ? "Saving…" : "Save Changes"}
      </button>
    </form>
  );
}

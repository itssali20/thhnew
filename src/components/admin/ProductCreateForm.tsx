"use client";

import { useActionState, useState } from "react";
import { createProduct, type AdminState } from "@/actions/admin";
import ImageUploadField from "@/components/admin/ImageUploadField";
import MultiImageUploadField from "@/components/admin/MultiImageUploadField";
import DocumentUploadField from "@/components/admin/DocumentUploadField";
import ProductArFields from "@/components/admin/ProductArFields";
import VariantEditor from "@/components/admin/VariantEditor";
import type { FlatCategoryNode } from "@/lib/taxonomy";
import { groupByDepartment } from "@/lib/category-groups";
import type { FilterGroupWithValues } from "@/lib/filters";
import { TIER_ORDER, TIER_META } from "@/lib/loyalty-constants";

const CATEGORIES = ["outdoor", "landscape", "fans", "smart", "power"];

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

const fieldCls =
  "w-full border border-stone-200 bg-white px-4 py-3 text-[14px] text-stone-900 placeholder:text-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-700/20 focus:border-amber-700 transition-colors";
const labelCls =
  "text-[11px] tracking-[0.2em] uppercase font-semibold text-stone-500 block mb-2";
const checkboxRowCls =
  "flex items-center gap-2.5 text-[13px] text-stone-700 py-1.5";

type TaxonOption = { id: string; name: string };

export default function ProductCreateForm({
  categoryOptions,
  spaceOptions,
  collectionOptions,
  styleOptions,
  filterGroups,
  giftProductOptions,
}: {
  categoryOptions: FlatCategoryNode[];
  spaceOptions: TaxonOption[];
  collectionOptions: TaxonOption[];
  styleOptions: TaxonOption[];
  filterGroups: FilterGroupWithValues[];
  giftProductOptions: TaxonOption[];
}) {
  const [state, formAction, pending] = useActionState<AdminState, FormData>(
    createProduct,
    undefined
  );

  const [openBoxChecked, setOpenBoxChecked] = useState(false);
  const [priceVal, setPriceVal] = useState("");
  const [stockVal, setStockVal] = useState("50");
  const [thursdaySaleChecked, setThursdaySaleChecked] = useState(false);
  const [thursdaySalePercentVal, setThursdaySalePercentVal] = useState("20");
  const [giftEnabled, setGiftEnabled] = useState(false);
  const [earlyAccessChecked, setEarlyAccessChecked] = useState(false);

  // Mirrors the server's own computation (see createProduct), for a live
  // "$X -> $Y" preview only, the save action always recomputes authoritatively.
  const thursdaySalePreview =
    thursdaySaleChecked && Number(priceVal) > 0 && Number(thursdaySalePercentVal) > 0
      ? Math.round(Number(priceVal) * (1 - Number(thursdaySalePercentVal) / 100) * 100) / 100
      : null;

  return (
    <form action={formAction} className="max-w-[560px] flex flex-col gap-6">
      {state?.error && (
        <p className="text-[13px] font-medium text-red-600 border border-red-200 bg-red-50 px-4 py-3 rounded-lg">
          {state.error}
        </p>
      )}

      <div>
        <label htmlFor="name" className={labelCls}>Name *</label>
        <input id="name" name="name" required className={fieldCls} />
      </div>

      <div>
        <label htmlFor="slug" className={labelCls}>URL Slug (optional, auto from name)</label>
        <input id="slug" name="slug" placeholder="my-product" className={fieldCls} />
      </div>

      <div>
        <label htmlFor="description" className={labelCls}>Description</label>
        <textarea id="description" name="description" rows={4} className={`${fieldCls} resize-none`} />
      </div>

      <div className="border-t border-stone-100 pt-6">
        <p className="text-[12px] tracking-[0.16em] uppercase font-semibold text-stone-700 mb-1">Product Photos</p>
        <p className="text-[12px] text-stone-400 mb-4">
          The Overview photo and gallery shown on this product&apos;s page, in listing cards, and
          in Google&apos;s structured data.
        </p>
        <div className="space-y-5">
          <ImageUploadField
            name="image"
            label="Main Image"
            prefix="product"
            hint="The primary photo shown everywhere this product appears. JPG, PNG or WEBP, up to 20 MB."
          />
          <MultiImageUploadField
            name="gallery"
            label="Gallery Images"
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
            <label htmlFor="seoTitle" className={labelCls}>SEO Title</label>
            <input id="seoTitle" name="seoTitle" placeholder="Product Name, THH Living" maxLength={70} className={fieldCls} />
            <p className="mt-1.5 text-[11px] text-stone-400">Around 50–60 characters shows best in search results.</p>
          </div>
          <div>
            <label htmlFor="seoDescription" className={labelCls}>SEO Description</label>
            <textarea id="seoDescription" name="seoDescription" rows={2} maxLength={200} className={`${fieldCls} resize-none`} />
            <p className="mt-1.5 text-[11px] text-stone-400">Around 150–160 characters shows best in search results.</p>
          </div>
          <div>
            <label htmlFor="imageAltText" className={labelCls}>Product Image ALT Text</label>
            <input id="imageAltText" name="imageAltText" placeholder="Product Name" maxLength={125} className={fieldCls} />
            <p className="mt-1.5 text-[11px] text-stone-400">
              Describes the main image and gallery to screen readers and Google Images. Leave blank to use the product name.
            </p>
          </div>
          <div>
            <label htmlFor="canonicalUrl" className={labelCls}>Canonical URL</label>
            <input id="canonicalUrl" name="canonicalUrl" type="url" placeholder="https://thhliving.com/products/your-slug" className={fieldCls} />
            <p className="mt-1.5 text-[11px] text-stone-400">
              Only set this if this product is a duplicate of another URL. Leave blank to use this product&apos;s own page.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label htmlFor="price" className={labelCls}>Price ($) *</label>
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
          <input id="comparePrice" name="comparePrice" type="number" step="0.01" disabled={thursdaySaleChecked} className={`${fieldCls} disabled:opacity-60 disabled:cursor-not-allowed`} />
        </div>
        <div>
          <label htmlFor="stock" className={labelCls}>Stock</label>
          <input id="stock" name="stock" type="number" value={stockVal} onChange={(e) => setStockVal(e.target.value)} className={fieldCls} />
        </div>
      </div>

      <div>
        <label htmlFor="shipsByDate" className={labelCls}>Ships By (optional)</label>
        <input id="shipsByDate" name="shipsByDate" type="date" className={fieldCls} />
        <p className="mt-1.5 text-[11px] text-stone-400">
          Shown to customers as &ldquo;Ships by 07.27.26&rdquo; beside the stock status.
          Leave blank to hide it.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="category" className={labelCls}>Category *</label>
          <select id="category" name="category" defaultValue="outdoor" className={`${fieldCls} cursor-pointer`}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="subcategoryLabel" className={labelCls}>Subcategory</label>
          <input id="subcategoryLabel" name="subcategoryLabel" placeholder="Wall Sconces" className={fieldCls} />
        </div>
      </div>

      <div>
        <label htmlFor="material" className={labelCls}>Material</label>
        <input id="material" name="material" placeholder="Die-Cast Aluminum" className={fieldCls} />
      </div>

      <div>
        <label htmlFor="sku" className={labelCls}>SKU (matches this to a Zoho Inventory item)</label>
        <input id="sku" name="sku" placeholder="e.g. THH-WS-001" className={fieldCls} />
      </div>

      <div className="border-t border-stone-100 pt-6">
        <p className="text-[12px] tracking-[0.16em] uppercase font-semibold text-stone-700 mb-3">Categories</p>
        <p className="text-[12px] text-stone-400 mb-3">
          What actually controls where this product shows up on the storefront&apos;s Collections
          page, separate from the basic Category field above. Check at least one, or this product
          won&apos;t appear under any category filter until you come back and set it.
        </p>
        {categoryOptions.length === 0 ? (
          <p className="text-[12px] text-stone-400">No categories yet, create some under Catalog → Categories.</p>
        ) : (
          // Grouped by department (Indoor Lighting, Power & Control, Kitchen &
          // Bath, …) in a fixed-height scroll box, every heading stays visible
          // as a landmark while scrolling instead of a single flat list where
          // a department added later (e.g. Kitchen & Bath, last in sort order)
          // silently sat below the fold with nothing to indicate it existed.
          <div className="max-h-80 overflow-y-auto border border-stone-100 rounded-lg divide-y divide-stone-100">
            {groupByDepartment(categoryOptions).map((group) => (
              <div key={group.root.id} className="p-4">
                <label className={`${checkboxRowCls} mb-1`}>
                  <input type="checkbox" name="categoryIds" value={group.root.id} className="accent-amber-700 w-4 h-4 shrink-0" />
                  <span className="font-semibold">{group.root.name}</span>
                </label>
                {group.children.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 pl-6">
                    {group.children.map((c) => (
                      <label key={c.id} className={checkboxRowCls}>
                        <input type="checkbox" name="categoryIds" value={c.id} className="accent-amber-700 w-4 h-4 shrink-0" />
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
                <input type="checkbox" name="spaceIds" value={s.id} className="accent-amber-700 w-4 h-4 shrink-0" />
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
                <input type="checkbox" name="collectionIds" value={c.id} className="accent-amber-700 w-4 h-4 shrink-0" />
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
                <input type="checkbox" name="styleIds" value={s.id} className="accent-amber-700 w-4 h-4 shrink-0" />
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
                        <input type="checkbox" name="filterValueIds" value={v.id} className="accent-amber-700 w-4 h-4 shrink-0" />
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
        <div className="mb-4 max-w-xs">
          <label htmlFor="availability" className={labelCls}>Availability Status</label>
          <select id="availability" name="availability" defaultValue="IN_STOCK" className={fieldCls}>
            {AVAILABILITY_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap gap-3">
          {[
            { name: "isNew", label: "New" },
            { name: "bestSeller", label: "Best Seller" },
            { name: "isFeatured", label: "Show on Homepage" },
            { name: "isPremium", label: "Premium Collection" },
            { name: "isProfessional", label: "Professional Series" },
          ].map((b) => (
            <label key={b.name} className="flex items-center gap-3 cursor-pointer bg-white border border-stone-200 rounded-lg px-4 py-3 hover:border-stone-300 transition-colors">
              <input type="checkbox" name={b.name} className="accent-amber-700 w-4 h-4" />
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
          <input type="checkbox" name="freeShippingEligible" className="accent-amber-700 w-4 h-4" />
          <span className="text-[12px] tracking-[0.08em] uppercase font-semibold text-stone-600">
            Free Shipping Eligible
          </span>
        </label>
      </div>

      <div className="border-t border-stone-100 pt-6">
        <p className="text-[12px] tracking-[0.16em] uppercase font-semibold text-stone-700 mb-1">Trust Badges</p>
        <p className="text-[12px] text-stone-400 mb-4">
          Controls which icon badges show on this product&apos;s page. Uncheck any that don&apos;t
          apply, none are required.
        </p>
        <div className="flex flex-wrap gap-3">
          {[
            { name: "showWarrantyBadge", label: "Warranty" },
            { name: "showShippingBadge", label: "Shipping" },
            { name: "showCheckoutBadge", label: "Secure Checkout" },
          ].map((b) => (
            <label key={b.name} className="flex items-center gap-3 cursor-pointer bg-white border border-stone-200 rounded-lg px-4 py-3 hover:border-stone-300 transition-colors">
              <input type="checkbox" name={b.name} defaultChecked className="accent-amber-700 w-4 h-4" />
              <span className="text-[12px] tracking-[0.08em] uppercase font-semibold text-stone-600">{b.label}</span>
            </label>
          ))}
          <label className="flex items-center gap-3 cursor-pointer bg-white border border-stone-200 rounded-lg px-4 py-3 hover:border-stone-300 transition-colors">
            <input type="checkbox" name="isCertified" className="accent-amber-700 w-4 h-4" />
            <span className="text-[12px] tracking-[0.08em] uppercase font-semibold text-stone-600">ETL Certified</span>
          </label>
        </div>
        <p className="text-[12px] text-stone-400 mt-2">
          Only check ETL Certified when confirmed by a real manufacturer certification for this exact SKU.
        </p>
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
            <select id="giftProductId" name="giftProductId" required={giftEnabled} defaultValue="" className={`${fieldCls} cursor-pointer`}>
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
              checked={openBoxChecked}
              onChange={(e) => setOpenBoxChecked(e.target.checked)}
              className="accent-amber-700 w-4 h-4"
            />
            <span className="text-[12px] tracking-[0.08em] uppercase font-semibold text-stone-600">Open Box</span>
          </label>
          <label className="flex items-center gap-3 cursor-pointer bg-white border border-stone-200 rounded-lg px-4 py-3 hover:border-stone-300 transition-colors">
            <input type="checkbox" name="isLastCall" className="accent-amber-700 w-4 h-4" />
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
                <select id="openBoxCondition" name="openBoxCondition" defaultValue="LIKE_NEW" className={fieldCls}>
                  {OPEN_BOX_CONDITION_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="openBoxQty" className={labelCls}>Quantity Available</label>
                <input id="openBoxQty" type="number" value={stockVal} onChange={(e) => setStockVal(e.target.value)} className={fieldCls} />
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
                ${Number(priceVal).toFixed(2)} → <strong>${thursdaySalePreview.toFixed(2)}</strong> on save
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
            <select id="minTier" name="minTier" defaultValue="ELITE" className={fieldCls}>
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
        <VariantEditor name="colors" mode="color" defaultValue={[]} imagePrefix="product-color" />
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
            placeholder="Select Cable Length"
            className={fieldCls}
          />
          <p className="mt-1 text-[11px] text-stone-400">
            Shown above the buttons. Defaults to &ldquo;Option&rdquo;.
          </p>
        </div>
        <VariantEditor name="sizes" mode="size" defaultValue={[]} imagePrefix="product-size" />
      </div>

      <div className="border-t border-stone-100 pt-6">
        <p className="text-[12px] tracking-[0.16em] uppercase font-semibold text-stone-700 mb-1">Story Section</p>
        <p className="text-[12px] text-stone-400 mb-4">
          The full-width dark editorial section shown below the product photos. Leave every field
          blank to skip it.
        </p>
        <div className="space-y-4">
          <div>
            <label htmlFor="storyTitle" className={labelCls}>Heading</label>
            <input id="storyTitle" name="storyTitle" placeholder="Light Caught in Glass" className={fieldCls} />
          </div>
          <div>
            <label htmlFor="storyBody" className={labelCls}>Body Text</label>
            <textarea id="storyBody" name="storyBody" rows={4} className={`${fieldCls} resize-none`} />
          </div>
          <ImageUploadField
            name="storyImage"
            label="Story Image"
            prefix="product-story"
            hint="Shown large, right side of the story section. JPG, PNG or WEBP, up to 20 MB."
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="storyButtonLabel" className={labelCls}>Button Label</label>
              <input id="storyButtonLabel" name="storyButtonLabel" placeholder="Contact Us" className={fieldCls} />
            </div>
            <div>
              <label htmlFor="storyButtonHref" className={labelCls}>Button Link</label>
              <input id="storyButtonHref" name="storyButtonHref" placeholder="/contact" className={fieldCls} />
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
          <DocumentUploadField name="installPdfUrl" label="Installation PDF" prefix="product-doc" />
          <DocumentUploadField name="userManualUrl" label="User Manual" prefix="product-doc" />
          <DocumentUploadField name="wiringDiagramUrl" label="Wiring Diagram" prefix="product-doc" />
          <DocumentUploadField name="smartSetupUrl" label="Smart App Setup Guide" prefix="product-doc" />
          <div>
            <label htmlFor="videoInstallUrl" className={labelCls}>Video Installation Link</label>
            <input id="videoInstallUrl" name="videoInstallUrl" placeholder="https://youtube.com/…" className={fieldCls} />
            <p className="mt-1.5 text-[11px] text-stone-400">A hosted video link (YouTube, Vimeo, etc.), not a file upload.</p>
          </div>
        </div>
      </div>

      <ProductArFields />

      <button
        type="submit"
        disabled={pending}
        className="bg-stone-900 text-white text-[11px] tracking-[0.3em] uppercase font-semibold px-10 py-4 rounded-lg hover:bg-amber-700 transition-colors w-fit disabled:opacity-60"
      >
        {pending ? "Creating…" : "Create Product"}
      </button>
    </form>
  );
}

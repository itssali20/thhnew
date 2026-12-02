import {
  getAllWarrantyTerms,
  WARRANTY_PRODUCT_TYPES,
  DEFAULT_WARRANTY_LABEL,
  DEFAULT_WARRANTY_TEXT,
} from "@/lib/warranty-terms";
import WarrantyTermForm from "@/components/admin/WarrantyTermForm";

export const metadata = { title: "Warranty Terms, Admin" };

export default async function AdminWarrantyTermsPage() {
  const rows = await getAllWarrantyTerms();
  const byType = new Map(rows.map((r) => [r.productType, r]));

  return (
    <div className="space-y-10">
      <div>
        <p className="text-[12px] tracking-[0.28em] uppercase font-semibold text-amber-700 mb-2">
          Storefront
        </p>
        <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight text-stone-900">
          Warranty Terms
        </h1>
        <p className="text-[14px] text-stone-500 mt-3 max-w-2xl">
          Assign warranty coverage by product type. The &quot;Default&quot; row is
          the sitewide fallback shown on the homepage and for any product
          type without its own override yet, currently set to the 5-Year
          Warranty. Product pages, the homepage, and the Warranty Policy
          page all read from these same terms, so they stay in sync
          automatically.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {WARRANTY_PRODUCT_TYPES.map((type) => {
          const row = byType.get(type.slug);
          return (
            <div
              key={type.slug}
              className="bg-white border border-stone-200 rounded-xl shadow-sm p-6"
            >
              <p className="text-[11px] tracking-[0.16em] uppercase font-semibold text-amber-700 mb-4">
                {type.name}
              </p>
              <WarrantyTermForm
                productType={type.slug}
                label={row?.label ?? DEFAULT_WARRANTY_LABEL}
                text={row?.text ?? DEFAULT_WARRANTY_TEXT}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

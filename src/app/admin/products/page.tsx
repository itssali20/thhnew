import Link from "next/link";
import Image from "next/image";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import ZohoSyncButton from "@/components/admin/ZohoSyncButton";
import { zohoConfigured } from "@/lib/zoho/zoho-client";
import { TIER_META } from "@/lib/loyalty-constants";

export const metadata = { title: "Products, Admin" };

export default async function AdminProducts() {
  // Newest first: a product just created is the one an admin is most likely
  // to be looking for, and the list is long enough that appending it to the
  // bottom meant scrolling past everything else to find it. Excludes
  // soft-deleted rows (see deleteProduct in actions/admin.ts), a deleted
  // static-catalog product's row stays in the DB but should read as gone
  // here too, same as an admin-created product's now does.
  const products = await db.product.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
        <div>
          <p className="text-[12px] tracking-[0.28em] uppercase font-semibold text-amber-700 mb-2">
            Manage
          </p>
          <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight text-stone-900">
            Products{" "}
            <span className="text-stone-300 text-3xl">({products.length})</span>
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <ZohoSyncButton configured={zohoConfigured()} />
          <Link
            href="/admin/products/new"
            className="bg-stone-900 text-white text-[11px] tracking-[0.2em] uppercase font-medium px-6 py-3 rounded-lg hover:bg-amber-700 transition-colors"
          >
            + New Product
          </Link>
        </div>
      </div>

      <div className="bg-white border border-stone-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[680px]">
            <thead className="bg-stone-50 border-b border-stone-100">
              <tr className="text-[11px] tracking-[0.14em] uppercase text-stone-500 font-semibold">
                <th className="px-6 py-3.5">Product</th>
                <th className="px-6 py-3.5">Category</th>
                <th className="px-6 py-3.5 text-right">Price</th>
                <th className="px-6 py-3.5 text-right">Stock</th>
                <th className="px-6 py-3.5"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-stone-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-4">
                      <div className="relative w-12 h-12 bg-stone-100 rounded-lg flex-shrink-0 overflow-hidden">
                        <Image src={p.image} alt={p.name} fill className="object-cover" sizes="48px" />
                      </div>
                      <div>
                        <span className="text-[14px] font-medium text-stone-900">{p.name}</span>
                        <div className="flex gap-2 mt-0.5">
                          {p.bestSeller && (
                            <span className="text-[9px] tracking-[0.15em] uppercase font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                              Best Seller
                            </span>
                          )}
                          {p.isNew && (
                            <span className="text-[9px] tracking-[0.15em] uppercase font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                              New
                            </span>
                          )}
                          {p.earlyAccess && (
                            <span className="text-[9px] tracking-[0.15em] uppercase font-semibold text-violet-700 bg-violet-50 px-2 py-0.5 rounded-full">
                              Early Access{p.minTier ? ` · ${TIER_META[p.minTier].label}` : ""}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-[12px] tracking-[0.1em] uppercase font-medium text-stone-400">
                    {p.category}
                  </td>
                  <td className="px-6 py-4 text-right text-[14px] font-semibold text-stone-900">
                    {formatPrice(Number(p.price))}
                  </td>
                  <td className="px-6 py-4 text-right text-[13px] text-stone-500">{p.stock}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-4">
                      {/* Opens the live storefront page in a new tab, so a
                          product just created can be checked without hunting
                          for it through the catalog. */}
                      <Link
                        href={`/products/${p.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] tracking-[0.15em] uppercase font-semibold text-stone-400 hover:text-stone-900 transition-colors whitespace-nowrap"
                      >
                        View ↗
                      </Link>
                      <Link
                        href={`/admin/products/${p.id}`}
                        className="text-[11px] tracking-[0.15em] uppercase font-semibold text-amber-700 hover:text-stone-900 transition-colors whitespace-nowrap"
                      >
                        Edit →
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

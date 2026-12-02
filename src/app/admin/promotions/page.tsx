import { db } from "@/lib/db";
import CreatePromoForm from "@/components/admin/CreatePromoForm";
import TogglePromoButton from "@/components/admin/TogglePromoButton";

export const metadata = { title: "Promotions, Admin" };

export default async function AdminPromotions() {
  const promotions = await db.thursdayPromotion.findMany({
    orderBy: { weekOf: "desc" },
  });

  return (
    <div className="space-y-12">
      <div>
        <p className="text-[12px] tracking-[0.28em] uppercase font-semibold text-amber-700 mb-2">
          Manage
        </p>
        <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight text-stone-900">
          THH Thursday
        </h1>
      </div>

      {/* Create form */}
      <div className="bg-white border border-stone-200 rounded-xl shadow-sm p-8">
        <h2 className="text-[12px] tracking-[0.22em] uppercase font-semibold text-stone-500 mb-6">
          Create New Promotion
        </h2>
        <CreatePromoForm />
      </div>

      {/* Promotions list */}
      <div className="bg-white border border-stone-200 rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-stone-100">
          <h2 className="text-[15px] tracking-[0.14em] uppercase font-semibold text-stone-800">
            All Promotions
          </h2>
        </div>

        {promotions.length === 0 ? (
          <p className="text-[14px] text-stone-400 p-10 text-center">
            No promotions yet. Create your first THH Thursday above.
          </p>
        ) : (
          <div className="divide-y divide-stone-100">
            {promotions.map((p) => (
              <div key={p.id} className="flex items-start justify-between gap-4 px-6 py-5 hover:bg-stone-50 transition-colors">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-1">
                    <span className="text-[11px] tracking-widest uppercase font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full">
                      {p.badge}
                    </span>
                    <span className={`text-[10px] tracking-widest uppercase font-semibold px-2 py-0.5 rounded-full ${
                      p.active ? "bg-emerald-50 text-emerald-700" : "bg-stone-100 text-stone-400"
                    }`}>
                      {p.active ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <p className="text-[15px] font-medium text-stone-900">{p.title}</p>
                  <p className="text-[13px] text-stone-500 mt-0.5">{p.description}</p>
                  <p className="text-[11px] text-stone-400 mt-1.5">
                    Week of{" "}
                    {new Date(p.weekOf).toLocaleDateString("en-US", {
                      weekday: "long",
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })}
                    {p.value ? ` · Value: ${p.value}` : ""}
                  </p>
                </div>
                <TogglePromoButton id={p.id} active={p.active} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

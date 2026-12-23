import DocumentUploadField from "@/components/admin/DocumentUploadField";

const fieldCls =
  "w-full border border-stone-200 bg-white px-4 py-3 text-[14px] text-stone-900 placeholder:text-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-700/20 focus:border-amber-700 transition-colors";
const labelCls = "text-[11px] tracking-[0.2em] uppercase font-semibold text-stone-500 block mb-2";

/** "View in AR" settings for the admin product forms: the .glb model and where it is placed. */
export default function ProductArFields({
  defaultUrl,
  defaultPlacement,
}: {
  defaultUrl?: string | null;
  defaultPlacement?: string | null;
}) {
  return (
    <div className="border-t border-stone-100 pt-6">
      <p className="text-[12px] tracking-[0.16em] uppercase font-semibold text-stone-700 mb-1">Augmented Reality</p>
      <p className="text-[12px] text-stone-400 mb-4">
        Upload a 3D model and the product page shows a &ldquo;View in AR&rdquo; button: on desktop it opens a QR code,
        on a phone it places the product in the customer&rsquo;s own room. Products without a model show no button.
      </p>
      <div className="grid grid-cols-1 gap-6">
        <DocumentUploadField
          kind="model"
          name="arModelUrl"
          label="3D Model (.glb)"
          defaultValue={defaultUrl}
          prefix="product-ar"
          hint="One .glb file, modelled at real size (1 unit = 1 metre), ideally under 15 MB so it loads fast on mobile."
        />
        <div>
          <label htmlFor="arPlacement" className={labelCls}>Placement</label>
          <select id="arPlacement" name="arPlacement" defaultValue={defaultPlacement === "wall" ? "wall" : "floor"} className={fieldCls}>
            <option value="floor">Floor or table (lamps, fans, post lights)</option>
            <option value="wall">Wall (sconces, wall lights)</option>
          </select>
        </div>
      </div>
    </div>
  );
}

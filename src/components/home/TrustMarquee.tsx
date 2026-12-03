import { getActiveShippingMessage } from "@/lib/shipping-message";
import { getDefaultWarrantyTerm } from "@/lib/warranty-terms";

/** Admin-driven service promises on a slow, pausable loop. */
export default async function TrustMarquee() {
  const [shipping, warranty] = await Promise.all([getActiveShippingMessage(), getDefaultWarrantyTerm()]);
  const items = [shipping, `${warranty.label}, ${warranty.text}`, "30-day returns", "Secure checkout", "Trade pricing for professionals"];

  const run = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center">
      {items.map((item) => (
        <li key={item} className="flex items-center whitespace-nowrap">
          <span className="px-8 text-[12px] font-medium uppercase tracking-[0.22em] text-warm-white/75">{item}</span>
          <span aria-hidden className="text-[10px] text-gold-bright">✦</span>
        </li>
      ))}
    </ul>
  );

  return (
    <section aria-label="Our promises" className="marquee-track overflow-hidden border-y border-warm-white/8 bg-night py-5">
      <div className="animate-marquee flex w-max">
        {run(false)}
        {run(true)}
      </div>
    </section>
  );
}

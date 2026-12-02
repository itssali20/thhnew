import { getActiveThursdayPromo } from "@/lib/loyalty";

export default async function ThursdayBanner() {
  const promo = await getActiveThursdayPromo();
  if (!promo) return null;

  return (
    <div className="bg-gold-soft text-night w-full py-2.5 px-4 text-center">
      <p className="text-[11px] tracking-[0.22em] uppercase font-semibold">
        <span className="mr-2">✦</span>
        <span className="font-bold">THH Thursday</span>
        <span className="mx-2">·</span>
        <span className="font-medium">{promo.badge}</span>
        <span className="mx-2">·</span>
        <span className="font-light">{promo.title}</span>
        <span className="ml-2">✦</span>
      </p>
    </div>
  );
}

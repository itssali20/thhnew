import { getHomeBanner } from "@/lib/home-banner";
import HomeBannerForm from "@/components/admin/HomeBannerForm";

export const metadata = { title: "Homepage Banner, Admin" };

export default async function AdminBannerPage() {
  const banner = await getHomeBanner();

  return (
    <div className="space-y-10">
      <div>
        <p className="text-[12px] tracking-[0.28em] uppercase font-semibold text-amber-700 mb-2">
          Storefront
        </p>
        <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight text-stone-900">
          Homepage Banner
        </h1>
        <p className="text-[14px] text-stone-500 mt-3 max-w-2xl">
          A promotional banner for sales and events. Edit the content and image,
          switch it on, and it appears on the homepage instantly.
        </p>
      </div>

      <div className="bg-white border border-stone-200 rounded-xl shadow-sm p-8">
        <HomeBannerForm banner={banner} />
      </div>
    </div>
  );
}

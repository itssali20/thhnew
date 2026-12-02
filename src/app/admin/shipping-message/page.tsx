import { getShippingMessage, DEFAULT_SHIPPING_MESSAGE } from "@/lib/shipping-message";
import ShippingMessageForm from "@/components/admin/ShippingMessageForm";

export const metadata = { title: "Shipping Message, Admin" };

export default async function AdminShippingMessagePage() {
  const setting = await getShippingMessage();

  return (
    <div className="space-y-10">
      <div>
        <p className="text-[12px] tracking-[0.28em] uppercase font-semibold text-amber-700 mb-2">
          Storefront
        </p>
        <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight text-stone-900">
          Shipping Message
        </h1>
        <p className="text-[14px] text-stone-500 mt-3 max-w-2xl">
          Controls the shipping copy shown in the header, homepage trust bar,
          cart, checkout, and shipping policy page. Keep this conservative
          until the UPS/Zoho shipping automation is fully tested, do not
          promise free shipping on every order.
        </p>
      </div>

      <div className="bg-white border border-stone-200 rounded-xl shadow-sm p-8">
        <ShippingMessageForm
          message={setting?.message ?? DEFAULT_SHIPPING_MESSAGE}
          active={setting?.active ?? true}
        />
      </div>
    </div>
  );
}

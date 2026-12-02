import { db } from "@/lib/db";
import EmailComposer from "@/components/admin/EmailComposer";

export const metadata = { title: "Email Customers, Admin" };

export default async function AdminEmailPage() {
  const [customers, coupons] = await Promise.all([
    db.user.findMany({
      where: { role: "USER", blocked: false },
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, email: true },
    }),
    db.coupon.findMany({
      where: { active: true, OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
      orderBy: { createdAt: "desc" },
      select: { code: true, percentOff: true },
    }),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[12px] tracking-[0.28em] uppercase font-semibold text-amber-700 mb-2">
          Marketing
        </p>
        <h1 className="font-serif text-4xl lg:text-5xl font-light tracking-tight text-stone-900">
          Email Customers
        </h1>
        <p className="mt-3 text-[14px] text-stone-500 max-w-2xl">
          Compose a message and send it to specific customers, everyone, or any
          address you type in. Each email is wrapped in the THH Living template
          and sent from info@thhliving.com.
        </p>
      </div>

      <EmailComposer customers={customers} coupons={coupons} />
    </div>
  );
}

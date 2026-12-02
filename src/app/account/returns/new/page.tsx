import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { returnEligibility, returnDeadline } from "@/lib/returns";
import { getReturnableQuantities } from "@/actions/returns";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ReturnWizard from "@/components/returns/ReturnWizard";

export const metadata: Metadata = { title: "Start a Return, THH Living" };

export default async function NewReturnPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const { order: orderNumber } = await searchParams;
  const session = await auth();
  if (!session?.user?.id) {
    redirect(`/login?callbackUrl=/account/returns/new${orderNumber ? `?order=${orderNumber}` : ""}`);
  }
  if (!orderNumber) redirect("/account?tab=orders");

  const order = await db.order.findUnique({
    where: { orderNumber },
    include: { items: true },
  });

  const owns =
    order &&
    (order.userId === session.user.id ||
      (session.user.email && order.email.toLowerCase() === session.user.email.toLowerCase()));

  const eligibility = order ? returnEligibility(order) : null;

  return (
    <>
      <Header />
      <main className="bg-ivory min-h-screen text-ink pt-27.5 lg:pt-30">
        <section className="max-w-3xl mx-auto px-6 lg:px-8 py-12 lg:py-16">
          <Link
            href={`/order/${orderNumber}`}
            className="inline-block mb-8 text-[12px] tracking-[0.18em] uppercase font-medium text-ink-muted hover:text-gold-ink transition-colors"
          >
            ← Back to order
          </Link>

          <p className="text-[12px] tracking-[0.4em] uppercase font-semibold text-gold-ink mb-3">
            Return Center
          </p>
          <h1 className="font-serif text-4xl lg:text-[52px] font-light tracking-tight mb-8">
            Return or Replace
          </h1>

          {!order || !owns ? (
            <Notice
              title="Order not found"
              body="We couldn't find that order on your account. Check the order number, or contact support."
            />
          ) : !eligibility?.eligible ? (
            <Notice title="Not eligible for return" body={eligibility?.reason ?? "This order can't be returned."} />
          ) : (
            <ReturnWizard
              orderNumber={order.orderNumber}
              deadline={returnDeadline(order.deliveredAt)?.toISOString() ?? null}
              items={await buildItems(order.id, order.items)}
            />
          )}
        </section>
      </main>
      <Footer />
    </>
  );
}

async function buildItems(
  orderId: string,
  items: { id: string; name: string; image: string; finish: string | null; unitPrice: unknown }[]
) {
  const returnable = await getReturnableQuantities(orderId);
  return items
    .map((it) => ({
      orderItemId: it.id,
      name: it.name,
      image: it.image,
      finish: it.finish,
      unitPrice: Number(it.unitPrice),
      maxQty: returnable[it.id] ?? 0,
    }))
    .filter((it) => it.maxQty > 0);
}

function Notice({ title, body }: { title: string; body: string }) {
  return (
    <div className="bg-white border border-line-light rounded-2xl p-10 text-center">
      <h2 className="font-serif text-2xl font-light text-ink mb-3">{title}</h2>
      <p className="text-ink-muted text-[15px] leading-relaxed max-w-md mx-auto mb-7">{body}</p>
      <Link
        href="/account?tab=orders"
        className="inline-block bg-ink text-white text-[11px] tracking-[0.22em] uppercase font-medium px-9 py-4 hover:bg-gold-ink transition-colors"
      >
        View My Orders
      </Link>
    </div>
  );
}

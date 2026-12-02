import Link from "next/link";

export default function CartCtaSection() {
  return (
    <section className="bg-night-soft border-t border-hairline py-20 lg:py-28 px-6 lg:px-14">
      <div className="max-w-[560px] mx-auto text-center">
        <h2 className="font-serif text-3xl lg:text-[38px] font-light text-warm-white mb-5 leading-tight">
          Ready to Complete Your Order?
        </h2>
        <div className="w-10 h-px bg-gold-soft/60 mx-auto mb-10" />
        <Link
          href="/checkout"
          className="inline-block bg-warm-white text-night text-[11px] tracking-[0.24em] uppercase font-medium px-16 py-5 hover:bg-gold-soft transition-colors duration-300"
        >
          Proceed to Checkout
        </Link>
      </div>
    </section>
  );
}

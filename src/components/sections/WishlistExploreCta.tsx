import Link from "next/link";

export default function WishlistExploreCta() {
  return (
    <section className="bg-night-soft border-t border-hairline py-20 lg:py-28 px-6 lg:px-14">
      <div className="max-w-[560px] mx-auto text-center">
        <h2 className="font-serif italic text-3xl lg:text-[40px] font-light text-warm-white leading-[1.2] mb-10">
          Exploring new horizons?
        </h2>

        <Link
          href="/collections"
          className="inline-block bg-warm-white text-night text-[11px] tracking-[0.24em] uppercase font-medium px-14 py-5 hover:bg-gold-soft transition-colors duration-300"
        >
          Continue Shopping
        </Link>
      </div>
    </section>
  );
}

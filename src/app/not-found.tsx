import Link from "next/link";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="bg-night text-warm-white min-h-screen pt-27.5 lg:pt-30 flex items-center">
        <section className="w-full px-6 lg:px-14 py-24 lg:py-32 text-center">
          <div className="max-w-xl mx-auto">
            <p className="text-[12px] tracking-[0.4em] uppercase font-semibold text-gold-soft mb-6">
              Error 404
            </p>
            <h1 className="font-serif text-5xl lg:text-[72px] font-light leading-[1.05] tracking-tight mb-7">
              This page has gone dark.
            </h1>
            <p className="text-[15px] lg:text-[17px] font-light text-warm-muted leading-[1.8] mb-10">
              The page you&rsquo;re looking for may have moved or no longer exists.
              Let us guide you back into the light.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/"
                className="inline-flex items-center gap-2.5 bg-gold-soft text-night text-[11px] tracking-[0.24em] uppercase font-semibold px-8 py-4 hover:bg-gold-bright transition-colors duration-300"
              >
                Return Home
              </Link>
              <Link
                href="/collections"
                className="inline-flex items-center gap-2.5 border border-hairline text-warm-white text-[11px] tracking-[0.24em] uppercase font-light px-8 py-4 hover:text-gold-soft hover:border-gold-soft/50 transition-colors duration-300"
              >
                Explore Collections
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Reveal from "@/components/ui/Reveal";

export const metadata: Metadata = {
  title: "Design My Space, THH Living",
  description:
    "Upload a photo of your outdoor space and let THH Living create a professional lighting, fans, smart home, and outdoor living design, with products, quantities, and budgets.",
};

const STEPS = [
  { n: "01", title: "Upload your space", body: "Add photos of your patio, backyard, entry, pool or any outdoor area." },
  { n: "02", title: "Tell us your vision", body: "Choose your style, goals and budget, we tailor everything to it." },
  { n: "03", title: "We design it", body: "Get lighting zones, product recommendations, quantities and budgets." },
  { n: "04", title: "Shop the design", body: "Add the entire project to your cart in one click, or save it for later." },
];

export default function DesignLandingPage() {
  return (
    <>
      <Header />
      <main className="bg-night text-warm-white">
        {/* Hero */}
        <section className="relative min-h-[88vh] flex items-center overflow-hidden pt-27.5 lg:pt-30">
          <div className="absolute inset-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/house2.png"
              alt="An outdoor space transformed by architectural lighting"
              className="h-full w-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-night via-night/70 to-night/50" />
            <div className="absolute inset-0 vignette" />
          </div>

          <div className="relative z-10 w-full max-w-[1500px] mx-auto px-6 lg:px-12 py-20">
            <Reveal variant="fade-up">
              <p className="text-[12px] tracking-[0.32em] uppercase font-semibold text-gold-soft mb-6">
                THH Living, Outdoor Living Design Platform
              </p>
              <h1 className="font-serif text-[clamp(2.6rem,6.5vw,5.5rem)] font-light leading-[1.02] tracking-tight max-w-4xl">
                Design My Space
              </h1>
              <p className="mt-7 text-[16px] lg:text-[18px] font-light text-warm-white/85 leading-[1.8] max-w-2xl">
                Upload a photo of your outdoor space and let THH Living create a
                professional design using our lighting, fans, smart home, and
                outdoor living products.
              </p>
              <div className="mt-10 flex flex-wrap items-center gap-4">
                <Link
                  href="/design/new"
                  className="group inline-flex items-center gap-3 bg-warm-white text-night text-[11px] tracking-[0.24em] uppercase font-medium px-12 py-5 hover:bg-gold-soft transition-colors duration-300"
                >
                  Start My Design
                  <span className="transition-transform duration-300 group-hover:translate-x-1">→</span>
                </Link>
              </div>
            </Reveal>
          </div>
        </section>

        {/* How it works */}
        <section className="px-6 lg:px-12 py-20 lg:py-28 max-w-[1500px] mx-auto">
          <div className="text-center mb-16">
            <p className="text-[12px] tracking-[0.32em] uppercase font-semibold text-gold-soft mb-4">
              How it works
            </p>
            <h2 className="font-serif text-3xl lg:text-5xl font-light tracking-tight">
              From photo to finished design
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-px bg-hairline border border-hairline">
            {STEPS.map((s) => (
              <div key={s.n} className="bg-night p-8 lg:p-10">
                <p className="font-serif text-4xl font-light text-gold-soft/70 mb-6">{s.n}</p>
                <h3 className="text-[16px] font-normal text-warm-white mb-3">{s.title}</h3>
                <p className="text-[14px] font-light text-warm-muted leading-[1.7]">{s.body}</p>
              </div>
            ))}
          </div>

          <div className="text-center mt-16">
            <Link
              href="/design/new"
              className="inline-flex items-center gap-3 border border-warm-white/40 text-warm-white text-[11px] tracking-[0.24em] uppercase font-light px-10 py-4 hover:border-gold-soft hover:text-gold-soft transition-colors duration-300"
            >
              Start My Design →
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

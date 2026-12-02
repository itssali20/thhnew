import Image from "next/image";
import Link from "next/link";
import Reveal from "@/components/ui/Reveal";

export default function EditorialBanner() {
  return (
    <section className="relative h-[80vh] min-h-[520px] w-full overflow-hidden bg-night">
      <div className="absolute inset-0 animate-kenburns">
        <Image
          src="/housee.png"
          alt="A hillside residence with an infinity pool transformed by architectural lighting at night"
          fill
          className="object-cover object-center"
          sizes="100vw"
        />
      </div>
      <div className="absolute inset-0 bg-night/55" />
      <div className="absolute inset-0 vignette" />

      <div className="relative z-10 h-full max-w-[1500px] mx-auto px-6 lg:px-12 flex flex-col items-center justify-center text-center">
        <Reveal variant="zoom">
          <p className="text-[12px] tracking-[0.32em] uppercase font-semibold text-gold-soft mb-7">
            The Philosophy of Stillness
          </p>
          <blockquote className="font-serif italic text-[clamp(1.8rem,4.5vw,3.6rem)] font-light text-warm-white leading-[1.2] tracking-tight max-w-4xl mx-auto mb-10">
            &ldquo;We do not light a space.<br />
            We allow the space to reveal itself.&rdquo;
          </blockquote>
          <Link
            href="/about"
            className="inline-flex items-center gap-3 text-[11px] tracking-[0.24em] uppercase font-light text-warm-white border-b border-gold-soft/50 pb-1.5 hover:text-gold-soft transition-colors duration-300"
          >
            Discover Our Story →
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

"use client";

import { useState } from "react";
import Image from "next/image";

export default function WishlistNewsletterSection() {
  const [email, setEmail] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setEmail("");
  }

  return (
    <section className="bg-night py-20 lg:py-28 px-6 lg:px-14">
      <div className="max-w-[1440px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-14 lg:gap-20 items-stretch">

          {/* Left: heading + description + form */}
          <div className="flex flex-col justify-center py-6 lg:py-10">
            <h2 className="font-serif text-4xl lg:text-5xl xl:text-[52px] font-light text-warm-white leading-[1.1] tracking-tight mb-7">
              Join the Inner Circle
            </h2>

            <p className="text-[15px] lg:text-base font-normal text-warm-muted leading-[1.85] mb-10 max-w-[340px]">
              Receive editorial updates on new collections, bespoke projects, and the art of architectural illumination.
            </p>

            {/* Inline email form with bottom-border only */}
            <form
              onSubmit={handleSubmit}
              className="flex items-end border-b border-hairline focus-within:border-gold-soft transition-colors max-w-[400px]"
            >
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="EMAIL ADDRESS"
                required
                className="flex-1 bg-transparent py-3 text-[11px] font-light tracking-[0.12em] text-warm-white placeholder:text-warm-dim focus:outline-none"
              />
              <button
                type="submit"
                className="pb-3 ml-8 text-[11px] tracking-[0.24em] uppercase font-light text-warm-white hover:text-gold-soft transition-colors duration-200 flex-shrink-0"
              >
                Join
              </button>
            </form>
          </div>

          {/* Right: product image on container */}
          <div className="bg-night-card border border-hairline flex items-center justify-center p-10 lg:p-14 min-h-[340px]">
            <div className="relative w-[180px] lg:w-[220px] aspect-[2/3]">
              <Image
                src="/beck.png"
                alt="Caelum Wall Light"
                fill
                className="object-contain"
                sizes="(max-width: 1024px) 180px, 220px"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

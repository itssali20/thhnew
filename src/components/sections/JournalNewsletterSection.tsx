"use client";

import { useState } from "react";

export default function JournalNewsletterSection() {
  const [email, setEmail] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setEmail("");
  }

  return (
    <section className="bg-night-soft border-t border-hairline py-24 lg:py-32 px-6 lg:px-14">
      <div className="max-w-[640px] mx-auto text-center">
        {/* Section label */}
        <p className="text-[11px] tracking-[0.22em] uppercase font-light text-gold-soft mb-7">
          The Society of Light
        </p>

        {/* Heading */}
        <h2 className="font-serif text-3xl sm:text-4xl lg:text-[42px] font-light text-warm-white leading-[1.2] tracking-tight mb-12">
          Receive our curated journal of architectural insights and limited editions.
        </h2>

        {/* Email form */}
        <form onSubmit={handleSubmit} className="flex items-stretch mb-5">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email Address"
            required
            className="flex-1 border border-hairline bg-transparent px-5 py-4 text-[12px] font-light text-warm-white placeholder:text-warm-dim focus:outline-none focus:border-gold-soft transition-colors duration-300"
          />
          <button
            type="submit"
            className="px-7 py-4 text-[11px] tracking-[0.24em] uppercase font-medium text-night bg-warm-white border border-warm-white hover:bg-gold-soft hover:border-gold-soft transition-colors duration-300 whitespace-nowrap"
          >
            Subscribe
          </button>
        </form>

        {/* Disclaimer */}
        <p className="text-[13px] font-normal text-warm-muted leading-[1.7]">
          By subscribing, you agree to our privacy policy and the silent refinement of night.
        </p>
      </div>
    </section>
  );
}

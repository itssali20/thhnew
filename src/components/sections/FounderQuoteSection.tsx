function PendantLampIcon() {
  return (
    <svg
      width="26"
      height="38"
      viewBox="0 0 26 38"
      fill="none"
      stroke="#B89455"
      strokeWidth="1.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* Cord */}
      <line x1="13" y1="0" x2="13" y2="7" />
      {/* Top cap */}
      <ellipse cx="13" cy="8.5" rx="5.5" ry="1.5" />
      {/* Shade, teardrop */}
      <path d="M3.5 10 Q1 22 13 36 Q25 22 22.5 10 Z" />
      {/* Shade top line */}
      <line x1="3.5" y1="10" x2="22.5" y2="10" />
    </svg>
  );
}

export default function FounderQuoteSection() {
  return (
    <section className="bg-obsidian py-28 lg:py-36 px-6 lg:px-14">
      <div className="max-w-3xl mx-auto text-center">
        {/* Icon */}
        <div className="flex justify-center mb-12">
          <PendantLampIcon />
        </div>

        {/* Quote */}
        <blockquote className="font-serif italic text-white font-light leading-tight tracking-tight mb-10 text-3xl sm:text-4xl lg:text-5xl xl:text-[56px]">
          &ldquo;We do not light a space. We allow the space to reveal itself.&rdquo;
        </blockquote>

        {/* Attribution */}
        <p className="text-[11px] tracking-[0.24em] uppercase font-light text-gold-soft">
          Elias Thorne, Founder
        </p>
      </div>
    </section>
  );
}

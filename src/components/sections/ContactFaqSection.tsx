"use client";

import { useState } from "react";

const faqs = [
  {
    question: "What is the typical lead time for orders?",
    answer:
      "Orders are generally processed within 1 to 3 business days. Standard orders ship in 3 to 7 business days, oversized products in 7 to 14 business days, and freight deliveries in 7 to 21 business days from our Miami, Florida facility.",
  },
  {
    question: "Do you provide site-specific lighting layouts?",
    answer:
      "Our design team can review your space and recommend fixtures and placement for your project. Submit a consultation request with your project details and photos, and a member of our team will follow up directly.",
  },
  {
    question: "What certifications do your products carry?",
    answer:
      "Certifications vary by fixture and are listed on each product page, most carry ETL/Intertek listing and an IP65 (or higher) water-resistance rating for outdoor use. Check the individual product's specification tab for exact ratings.",
  },
  {
    question: "Do you offer finish customization beyond standard options?",
    answer:
      "Each fixture is offered in the finish options shown on its product page. We don't currently offer custom powder coating or hand-finishing, reach out to our concierge team if you have a specific project need.",
  },
  {
    question: "Is installation support available?",
    answer:
      "We provide installation guides and documentation for every fixture (available on the product page and after warranty registration). We recommend licensed electricians for hardwired installations; our concierge team can answer product-specific questions before you begin.",
  },
];

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="12"
      height="8"
      viewBox="0 0 12 8"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 text-gold-ink transition-transform duration-300 ${
        open ? "rotate-180" : ""
      }`}
      aria-hidden="true"
    >
      <path d="M1 1l5 5 5-5" />
    </svg>
  );
}

export default function ContactFaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  function toggle(i: number) {
    setOpenIndex(openIndex === i ? null : i);
  }

  return (
    <section className="bg-ivory py-20 lg:py-28 px-6 lg:px-14">
      <div className="max-w-360 mx-auto">
        {/* Section header */}
        <div className="mb-10 max-w-xl">
          <p className="text-[12px] tracking-[0.3em] uppercase font-semibold text-gold-ink mb-4">
            Frequently Asked
          </p>
          <h2 className="font-serif text-3xl lg:text-[40px] font-light text-ink leading-tight mb-3">
            Before you reach out
          </h2>
          <p className="text-[15px] font-normal text-ink-muted leading-relaxed">
            A few common questions, if yours isn&apos;t here, the form above reaches our
            team directly.
          </p>
        </div>

        {/* Accordion */}
        <div>
          {faqs.map((faq, i) => (
            <div key={i} className="border-b border-line-light">
              <button
                onClick={() => toggle(i)}
                className="w-full flex items-center justify-between gap-6 py-5 text-left group"
                aria-expanded={openIndex === i}
              >
                <span className="text-[15.5px] font-medium text-ink leading-snug group-hover:text-gold-ink transition-colors duration-200">
                  {faq.question}
                </span>
                <ChevronIcon open={openIndex === i} />
              </button>

              {/* Answer */}
              <div
                className={`overflow-hidden transition-all duration-300 ease-in-out ${
                  openIndex === i ? "max-h-60 pb-6" : "max-h-0"
                }`}
              >
                <p className="text-[15px] font-normal text-ink-muted leading-[1.8] max-w-3xl">
                  {faq.answer}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

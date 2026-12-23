import Eyebrow from "@/components/ui/Eyebrow";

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

export default function ContactFaqSection() {
  return (
    <section aria-labelledby="faq-title" className="bg-ivory px-3 pb-20 text-ink sm:px-4 lg:pb-28">
      <div className="mx-auto grid max-w-400 gap-10 rounded-[28px] bg-white p-7 ring-1 ring-ink/6 sm:p-10 lg:grid-cols-12 lg:p-14">
        <div className="lg:col-span-4">
          <Eyebrow tone="light">Frequently asked</Eyebrow>
          <h2 id="faq-title" className="mt-6 font-serif text-[clamp(2rem,3.4vw,3.25rem)] font-light leading-[1.05]">
            Before you <em className="text-gold-ink">reach out.</em>
          </h2>
          <p className="mt-4 max-w-sm text-[15px] leading-[1.75] text-ink-muted">
            A few common questions. If yours isn&apos;t here, the form above reaches our team directly.
          </p>
        </div>
        <div className="space-y-2.5 lg:col-span-8">
          {faqs.map((faq) => (
            <details key={faq.question} className="group rounded-2xl bg-ivory-soft ring-1 ring-line-light open:bg-white open:ring-ink/15">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 px-6 py-5 text-[16px] font-medium leading-snug [&::-webkit-details-marker]:hidden">
                {faq.question}
                <span
                  aria-hidden
                  className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-ink ring-1 ring-ink/10 transition-transform duration-300 group-open:rotate-45 group-open:bg-ink group-open:text-warm-white"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </span>
              </summary>
              <p className="max-w-3xl px-6 pb-6 text-[15px] leading-[1.8] text-ink-muted">{faq.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

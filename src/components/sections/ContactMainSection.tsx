"use client";

import { useActionState } from "react";
import Link from "next/link";
import { submitContact, type FormState } from "@/actions/forms";
import { SOCIAL_LINKS } from "@/constants/navigation";

const projectNatures = [
  "Residential",
  "Commercial",
  "Hospitality",
  "Bespoke Commission",
  "Trade Partnership",
  "Architectural Specification",
];

function ChevronDown() {
  return (
    <svg width="10" height="6" viewBox="0 0 10 6" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 1l4 4 4-4" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m2 6 10 7 10-7" />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

const fieldWrap = "flex flex-col gap-2";
const labelCls = "text-[11px] tracking-[0.2em] uppercase font-light text-warm-muted";
const inputCls =
  "w-full border border-hairline bg-night-soft/50 px-4 py-3.5 text-[14px] font-light text-warm-white placeholder:text-warm-dim focus:outline-none focus:border-gold-soft transition-colors duration-200";

export default function ContactMainSection() {
  const [state, formAction, pending] = useActionState<FormState, FormData>(submitContact, undefined);

  return (
    <section className="relative bg-night overflow-hidden">
      {/* Ambient accent glow, no stock photography, just the brand's own light */}
      <div className="pointer-events-none absolute -top-24 -right-24 w-[420px] h-[420px] bg-gold-soft/[0.07] blur-[120px]" aria-hidden="true" />
      <div className="pointer-events-none absolute bottom-0 left-0 w-[320px] h-[320px] bg-gold-soft/[0.05] blur-[100px]" aria-hidden="true" />

      <div className="relative py-16 lg:py-24 px-6 lg:px-14">
        <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-12 lg:gap-20 items-start">

          {/* LEFT: Form card */}
          <div className="bg-night-card border border-hairline px-7 py-10 sm:px-10 sm:py-12">
            <p className="text-[11px] tracking-[0.28em] uppercase font-semibold text-gold-soft mb-3">
              Direct Inquiry
            </p>
            <h2 className="font-serif text-[28px] lg:text-[32px] font-light text-warm-white leading-tight mb-8">
              Tell us about your project
            </h2>

            {state?.ok ? (
              <div className="py-12 text-center">
                <div className="w-14 h-14 rounded-full border border-gold-soft/40 text-gold-soft flex items-center justify-center mx-auto mb-6">
                  <CheckIcon />
                </div>
                <h3 className="font-serif text-2xl font-light text-warm-white mb-3">
                  Inquiry Received
                </h3>
                <p className="text-[15px] font-normal text-warm-muted leading-[1.85] max-w-sm mx-auto">
                  Thank you, a member of our concierge team will reply to your email within
                  one business day.
                </p>
              </div>
            ) : (
              <form action={formAction} className="flex flex-col gap-6">
                {state?.error && (
                  <p className="text-[13px] font-light text-red-400 border border-red-400/30 bg-red-400/5 px-4 py-3">
                    {state.error}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className={fieldWrap}>
                    <label htmlFor="contact-name" className={labelCls}>Full Name</label>
                    <input id="contact-name" type="text" name="name" required placeholder="Jane Doe" className={inputCls} />
                  </div>
                  <div className={fieldWrap}>
                    <label htmlFor="contact-email" className={labelCls}>Email Address</label>
                    <input id="contact-email" type="email" name="email" required placeholder="jane@email.com" className={inputCls} />
                  </div>
                </div>

                <div className={fieldWrap}>
                  <label htmlFor="contact-nature" className={labelCls}>Nature of Project</label>
                  <div className="relative">
                    <select
                      id="contact-nature"
                      name="projectNature"
                      defaultValue=""
                      className={`${inputCls} appearance-none cursor-pointer pr-11`}
                    >
                      <option value="" disabled>
                        Select an option
                      </option>
                      {projectNatures.map((n) => (
                        <option key={n} value={n}>{n}</option>
                      ))}
                    </select>
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-warm-muted">
                      <ChevronDown />
                    </div>
                  </div>
                </div>

                <div className={fieldWrap}>
                  <label htmlFor="contact-brief" className={labelCls}>Project Brief</label>
                  <textarea
                    id="contact-brief"
                    name="brief"
                    required
                    rows={5}
                    placeholder="Tell us about your space, timeline, and what you're hoping to achieve…"
                    className={`${inputCls} resize-none`}
                  />
                </div>

                <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-4">
                  <button
                    type="submit"
                    disabled={pending}
                    className="bg-warm-white text-night text-[11px] tracking-[0.26em] uppercase font-semibold px-10 py-4 hover:bg-gold-soft transition-colors duration-300 disabled:opacity-60"
                  >
                    {pending ? "Sending…" : "Send Inquiry"}
                  </button>
                  <p className="text-[12px] font-light text-warm-dim">
                    We typically reply within one business day.
                  </p>
                </div>
              </form>
            )}
          </div>

          {/* RIGHT: Direct lines + Trade + Social */}
          <div className="flex flex-col text-white/90 lg:pt-2">
            <p className="text-[11px] tracking-[0.28em] uppercase font-semibold text-gold-soft mb-7">
              Reach Us Directly
            </p>

            <div className="space-y-6 mb-10">
              <div className="flex items-start gap-4">
                <span className="text-gold-soft mt-0.5"><MailIcon /></span>
                <div>
                  <p className="text-[11px] tracking-[0.14em] uppercase font-medium text-white/45 mb-1">Email</p>
                  <a href="mailto:info@thhliving.com" className="font-serif text-[19px] font-light text-white hover:text-gold-soft transition-colors duration-300">
                    info@thhliving.com
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <span className="text-gold-soft mt-0.5"><PinIcon /></span>
                <div>
                  <p className="text-[11px] tracking-[0.14em] uppercase font-medium text-white/45 mb-1">Fulfillment &amp; Customer Care</p>
                  <p className="font-serif text-[19px] font-light text-white">Miami, Florida</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <span className="text-gold-soft mt-0.5"><ClockIcon /></span>
                <div>
                  <p className="text-[11px] tracking-[0.14em] uppercase font-medium text-white/45 mb-1">Response Time</p>
                  <p className="text-[14px] font-light text-white/70 leading-relaxed">
                    Within one business day, Monday, Saturday. For an immediate answer, use the
                    live chat in the corner of your screen.
                  </p>
                </div>
              </div>
            </div>

            <div className="h-px bg-white/12 mb-10" />

            {/* Trade Support */}
            <div className="mb-auto pb-10">
              <p className="text-[11px] tracking-[0.22em] uppercase font-light text-white/45 mb-4">
                Trade Support
              </p>
              <p className="text-[13px] font-light text-white/60 leading-[1.9] mb-5 max-w-[320px]">
                Access exclusive resources and tiered pricing for architects, designers, and
                industry professionals.
              </p>
              <Link
                href="/trade"
                className="inline-flex items-center gap-2 text-[11px] tracking-[0.22em] uppercase font-light text-white/70 border-b border-white/25 pb-0.5 hover:text-gold-soft hover:border-gold-soft transition-colors duration-300"
              >
                Register for Trade
                <span aria-hidden="true">→</span>
              </Link>
            </div>

            {/* Social links */}
            {SOCIAL_LINKS.length > 0 && (
              <div className="flex items-center gap-6 pt-8 border-t border-white/12">
                {SOCIAL_LINKS.map((s, i) => (
                  <span key={s.label} className="flex items-center gap-6">
                    <a
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] tracking-[0.22em] uppercase font-light text-white/45 hover:text-gold-soft transition-colors duration-300"
                    >
                      {s.label}
                    </a>
                    {i < SOCIAL_LINKS.length - 1 && (
                      <span className="text-white/20 text-[10px]" aria-hidden="true">|</span>
                    )}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

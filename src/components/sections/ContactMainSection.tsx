"use client";

import { useActionState } from "react";
import Eyebrow from "@/components/ui/Eyebrow";
import PillLink from "@/components/ui/PillLink";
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
const labelCls = "text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted";
const inputCls =
  "w-full rounded-2xl bg-ivory-soft px-5 py-4 text-[15px] text-ink ring-1 ring-line-light outline-none transition placeholder:text-ink-dim focus:bg-white focus:ring-2 focus:ring-ink";

function Detail({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-4">
      <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full bg-gold-bright/15 text-gold-bright">{icon}</span>
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-warm-white/50">{label}</p>
        <div className="mt-1">{children}</div>
      </div>
    </div>
  );
}

export default function ContactMainSection() {
  const [state, formAction, pending] = useActionState<FormState, FormData>(submitContact, undefined);

  return (
    <section aria-labelledby="contact-form-title" className="bg-ivory px-3 py-20 text-ink sm:px-4 lg:py-28">
      <div className="mx-auto grid max-w-400 items-start gap-3 lg:grid-cols-12">
        <div className="rounded-[28px] bg-white p-7 ring-1 ring-ink/6 sm:p-10 lg:col-span-7 lg:p-14">
          <Eyebrow tone="light">Direct inquiry</Eyebrow>
          <h2 id="contact-form-title" className="mt-6 font-serif text-[clamp(2rem,3.4vw,3.25rem)] font-light leading-[1.05]">
            Tell us about <em className="text-gold-ink">your project.</em>
          </h2>

          {state?.ok ? (
            <div className="mt-10 rounded-3xl bg-ivory-soft px-6 py-14 text-center ring-1 ring-line-light">
              <div className="mx-auto mb-6 flex size-14 items-center justify-center rounded-full bg-ink text-warm-white">
                <CheckIcon />
              </div>
              <h3 className="font-serif text-[28px] font-light">Inquiry received.</h3>
              <p className="mx-auto mt-3 max-w-sm text-[15px] leading-[1.8] text-ink-muted">
                Thank you, a member of our concierge team will reply to your email within one business day.
              </p>
            </div>
          ) : (
            <form action={formAction} className="mt-10 flex flex-col gap-6">
              {state?.error && (
                <p role="alert" className="rounded-2xl bg-rose-50 px-5 py-3.5 text-[14px] text-rose-800 ring-1 ring-rose-200">
                  {state.error}
                </p>
              )}

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className={fieldWrap}>
                  <label htmlFor="contact-name" className={labelCls}>Full name</label>
                  <input id="contact-name" type="text" name="name" required autoComplete="name" placeholder="Jane Doe" className={inputCls} />
                </div>
                <div className={fieldWrap}>
                  <label htmlFor="contact-email" className={labelCls}>Email address</label>
                  <input id="contact-email" type="email" name="email" required autoComplete="email" placeholder="jane@email.com" className={inputCls} />
                </div>
              </div>

              <div className={fieldWrap}>
                <label htmlFor="contact-nature" className={labelCls}>Nature of project</label>
                <div className="relative">
                  <select id="contact-nature" name="projectNature" defaultValue="" className={`${inputCls} cursor-pointer appearance-none pr-12`}>
                    <option value="" disabled>
                      Select an option
                    </option>
                    {projectNatures.map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 text-ink-muted">
                    <ChevronDown />
                  </div>
                </div>
              </div>

              <div className={fieldWrap}>
                <label htmlFor="contact-brief" className={labelCls}>Project brief</label>
                <textarea
                  id="contact-brief"
                  name="brief"
                  required
                  rows={5}
                  placeholder="Tell us about your space, timeline, and what you're hoping to achieve…"
                  className={`${inputCls} resize-none`}
                />
              </div>

              <div className="flex flex-col gap-4 pt-2 sm:flex-row sm:items-center">
                <button
                  type="submit"
                  disabled={pending}
                  className="h-14 rounded-full bg-ink px-9 text-[12px] font-semibold uppercase tracking-[0.18em] text-warm-white transition-colors duration-300 hover:bg-gold-ink disabled:opacity-60"
                >
                  {pending ? "Sending…" : "Send inquiry"}
                </button>
                <p className="text-[13px] text-ink-dim">We typically reply within one business day.</p>
              </div>
            </form>
          )}
        </div>

        <div className="grid gap-3 lg:sticky lg:top-28 lg:col-span-5">
          <div className="rounded-[28px] bg-night p-8 text-warm-white lg:p-10">
            <Eyebrow>Reach us directly</Eyebrow>
            <div className="mt-8 space-y-7">
              <Detail icon={<MailIcon />} label="Email">
                <a href="mailto:info@thhliving.com" className="font-serif text-[22px] font-light transition-colors hover:text-gold-bright">
                  info@thhliving.com
                </a>
              </Detail>
              <Detail icon={<PinIcon />} label="Fulfillment & customer care">
                <p className="font-serif text-[22px] font-light">Miami, Florida</p>
              </Detail>
              <Detail icon={<ClockIcon />} label="Response time">
                <p className="text-[14px] font-light leading-relaxed text-warm-muted">
                  Within one business day, Monday to Saturday. For an immediate answer, use the live chat in the corner of
                  your screen.
                </p>
              </Detail>
            </div>
            {SOCIAL_LINKS.length > 0 && (
              <div className="mt-9 flex flex-wrap gap-2 border-t border-warm-white/10 pt-7">
                {SOCIAL_LINKS.map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full border border-warm-white/20 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-warm-white/80 transition-colors hover:border-gold-bright hover:text-gold-bright"
                  >
                    {s.label}
                  </a>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-[28px] bg-gold-bright p-8 text-ink lg:p-10">
            <Eyebrow tone="ink">Trade support</Eyebrow>
            <p className="mt-5 font-serif text-[26px] font-light leading-[1.15]">
              Tiered pricing and resources for architects, designers and builders.
            </p>
            <PillLink href="/trade" variant="dark" className="mt-7">
              Register for Trade
            </PillLink>
          </div>
        </div>
      </div>
    </section>
  );
}

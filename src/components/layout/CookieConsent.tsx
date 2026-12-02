"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const CONSENT_KEY = "thh-cookie-consent";

export default function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem(CONSENT_KEY)) setVisible(true);
  }, []);

  function accept() {
    localStorage.setItem(CONSENT_KEY, "accepted");
    setVisible(false);
  }

  function decline() {
    localStorage.setItem(CONSENT_KEY, "declined");
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-[100] px-4 pb-4 sm:px-6 sm:pb-6">
      <div className="mx-auto max-w-[720px] bg-night text-warm-white shadow-2xl rounded-none sm:rounded-lg border border-white/10 px-6 py-6 sm:px-8 sm:py-7">
        <p className="text-[11px] tracking-[0.2em] uppercase font-semibold text-gold-soft mb-2.5">
          Cookie Notice
        </p>
        <p className="text-[13px] leading-relaxed text-warm-white/75 mb-5">
          We use cookies to remember your preferences, keep your cart working,
          analyze site traffic, and improve your shopping experience. By
          clicking &ldquo;Accept&rdquo;, you consent to our use of cookies. See
          our{" "}
          <Link href="/privacy" className="text-gold-soft underline underline-offset-2 hover:text-warm-white transition-colors">
            Privacy Policy
          </Link>{" "}
          to learn more.
        </p>
        <div className="flex flex-col-reverse sm:flex-row gap-3 sm:justify-end">
          <button
            type="button"
            onClick={decline}
            className="text-[11px] tracking-[0.18em] uppercase font-semibold px-6 py-3 border border-white/20 text-warm-white/80 hover:border-white/40 hover:text-warm-white transition-colors"
          >
            Decline
          </button>
          <button
            type="button"
            onClick={accept}
            className="text-[11px] tracking-[0.18em] uppercase font-semibold px-6 py-3 bg-gold-soft text-night hover:bg-warm-white transition-colors"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}

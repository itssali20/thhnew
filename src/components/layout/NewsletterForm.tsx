"use client";

import { useActionState } from "react";
import { subscribeNewsletter, type FormState } from "@/actions/forms";

export default function NewsletterForm() {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    subscribeNewsletter,
    undefined
  );

  if (state?.ok) {
    return (
      <p className="text-[14px] font-light text-gold-soft py-3">
        Thank you, you&apos;re on the list.
      </p>
    );
  }

  return (
    <form action={formAction} className="w-full">
      <div className="flex items-center border-b border-warm-dim/60 focus-within:border-gold-soft transition-colors duration-300 pb-3">
        <input
          type="email"
          name="email"
          required
          placeholder="Your email address"
          aria-label="Email address"
          className="flex-1 bg-transparent text-[14px] font-light text-warm-white placeholder:text-warm-dim outline-none"
        />
        <button
          type="submit"
          disabled={pending}
          className="text-[11px] tracking-[0.24em] uppercase font-light text-black hover:text-gold-soft transition-colors duration-300 whitespace-nowrap pl-4 disabled:opacity-60"
        >
          {pending ? "…" : "Subscribe →"}
        </button>
      </div>
      <p className="mt-4 text-[10px] font-light text-warm-dim leading-relaxed">
        {state?.error ?? "By subscribing you agree to our privacy policy. Unsubscribe anytime."}
      </p>
    </form>
  );
}

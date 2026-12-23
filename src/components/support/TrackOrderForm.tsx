"use client";

import { useActionState } from "react";
import { trackOrder, type TrackState } from "@/actions/orders";
import { PillArrow, pillClass } from "@/components/ui/PillLink";
import { fieldInput, fieldLabel, formError } from "@/components/ui/form-styles";

export default function TrackOrderForm() {
  const [state, formAction, pending] = useActionState<TrackState, FormData>(trackOrder, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      {state?.error && (
        <p role="alert" className={formError}>
          {state.error}
        </p>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="track-order-number" className={fieldLabel}>
            Order number
          </label>
          <input
            id="track-order-number"
            name="orderId"
            type="text"
            placeholder="THH-XXXXXX"
            autoCapitalize="characters"
            required
            className={`${fieldInput} uppercase placeholder:normal-case`}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="track-email" className={fieldLabel}>
            Email used at checkout
          </label>
          <input
            id="track-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="jane@email.com"
            required
            className={fieldInput}
          />
        </div>
      </div>

      <button type="submit" disabled={pending} className={pillClass("dark", "mt-2 w-fit disabled:opacity-60")}>
        {pending ? "Finding your order…" : "Track order"}
        <PillArrow variant="dark" />
      </button>
    </form>
  );
}

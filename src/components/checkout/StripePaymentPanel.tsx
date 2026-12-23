"use client";

import { useState } from "react";
import {
  Elements,
  PaymentElement,
  ExpressCheckoutElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import { getStripe } from "@/lib/stripe-client";
import { PillArrow, pillClass } from "@/components/ui/PillLink";
import { formError } from "@/components/ui/form-styles";

// Matches the checkout's own ink/gold-ink palette so the card fields don't
// look like a bolted-on third-party widget (see src/app/globals.css).
const appearance = {
  theme: "stripe" as const,
  variables: {
    colorPrimary: "#8A6535",
    colorText: "#1c1813",
    colorTextSecondary: "#6f6555",
    colorDanger: "#dc2626",
    colorBackground: "#ffffff",
    fontFamily: "'Segoe UI', Helvetica, Arial, sans-serif",
    fontSizeBase: "15px",
    borderRadius: "16px",
    spacingUnit: "4px",
  },
  rules: {
    ".Input": { borderColor: "#e2d9c8", padding: "15px 18px", boxShadow: "none" },
    ".Input:focus": { borderColor: "#8A6535", boxShadow: "0 0 0 1px #8A6535" },
    ".Label": {
      fontSize: "11px",
      letterSpacing: "0.18em",
      textTransform: "uppercase",
      fontWeight: "600",
      color: "#6f6555",
    },
    // The "Card" / "Klarna" / etc. method-selector rows.
    ".AccordionItem": { fontSize: "15px", padding: "14px 16px" },
  },
};

type BillingDetails = {
  name: string;
  email: string;
  phone?: string | null;
  address: {
    line1: string;
    line2?: string | null;
    city: string;
    state?: string | null;
    postal_code: string;
    country: string;
  };
};

function PayForm({
  orderNumber,
  billing,
}: {
  orderNumber: string;
  billing?: BillingDetails;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // Whether the browser actually offers at least one express wallet (Apple
  // Pay / Google Pay / Link). Undefined `availablePaymentMethods` from
  // onReady means none, in which case we hide the express area entirely so
  // there's no orphan "Or pay with card" divider above an empty space.
  const [hasExpress, setHasExpress] = useState(false);

  // Shared by the express buttons (Apple Pay / Google Pay / Link) and the
  // manual "Pay Now" button below, both end the same way: confirm the same
  // PaymentIntent behind this Elements instance.
  async function confirm() {
    if (!stripe || !elements) return;
    setSubmitting(true);
    setError(null);

    // "if_required" keeps card/wallet payments right here on this page, no
    // redirect. Klarna (and any 3DS card challenge) still redirects
    // regardless, that's inherent to those payment methods. The billing
    // address (possibly distinct from shipping) rides along here so the card
    // issuer's AVS check has a real address/ZIP to verify.
    const result = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/order/${orderNumber}`,
        ...(billing
          ? {
              payment_method_data: {
                billing_details: {
                  name: billing.name,
                  email: billing.email,
                  phone: billing.phone || undefined,
                  address: {
                    line1: billing.address.line1,
                    line2: billing.address.line2 || undefined,
                    city: billing.address.city,
                    state: billing.address.state || undefined,
                    postal_code: billing.address.postal_code,
                    country: billing.address.country,
                  },
                },
              },
            }
          : {}),
      },
      redirect: "if_required",
    });

    if (result.error) {
      setError(result.error.message ?? "Payment failed. Please check your details and try again.");
      setSubmitting(false);
      return;
    }

    // An absent error does NOT mean the money moved. Buy-now-pay-later methods
    // (Klarna, Zip, Afterpay, Affirm) and Cash App settle asynchronously, so the
    // intent comes back as "processing" or "requires_action" and only becomes
    // "succeeded" later, via webhook. Treating anything but "succeeded" as paid
    // here would show a confirmation and fulfil an order that was never funded.
    const status = result.paymentIntent?.status;

    if (status === "requires_payment_method" || status === "canceled") {
      setError("That payment wasn't completed. Please try again or use a different method.");
      setSubmitting(false);
      return;
    }

    // "succeeded" goes to the confirmation; "processing" / "requires_action"
    // land on the same page, which reads the live status from Stripe and shows
    // "Awaiting Payment" until the webhook confirms it.
    window.location.href = `/order/${orderNumber}?payment_intent=${result.paymentIntent.id}`;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void confirm();
  }

  return (
    <div className="p-6 lg:p-8">
      {/* One-tap Apple Pay / Google Pay only, Link's express button is
          explicitly turned off here (still works from within the "Card"
          accordion below if a customer already has a Link account). The
          element renders nothing when the browser/device offers neither
          wallet (Apple Pay is Safari/Apple-only, Google Pay needs a Chrome
          profile with a saved card), onReady tells us which, so the divider
          only shows when a wallet button is actually present. */}
      <ExpressCheckoutElement
        options={{ buttonHeight: 48, paymentMethods: { link: "never" } }}
        onConfirm={() => void confirm()}
        onReady={({ availablePaymentMethods }) => setHasExpress(!!availablePaymentMethods)}
      />

      {hasExpress && (
        <div className="flex items-center gap-3 my-6">
          <span className="h-px flex-1 bg-line-light" />
          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-dim">
            Or pay with card
          </span>
          <span className="h-px flex-1 bg-line-light" />
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {/* Name/email/billing address are already collected in the checkout
            steps above and sent via payment_method_data in confirm(), asking
            again here would duplicate the same fields for the customer. */}
        <PaymentElement
          options={{ fields: { billingDetails: { name: "never", email: "never", address: "never" } } }}
        />
        {error && (
          <p role="alert" className={`mt-4 ${formError}`}>
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={!stripe || submitting}
          className={pillClass("dark", "mt-6 h-16 w-full justify-between disabled:opacity-60")}
        >
          {submitting ? "Processing…" : "Pay now"}
          <PillArrow variant="dark" />
        </button>
      </form>
    </div>
  );
}

/**
 * Mounts Stripe's Payment Element + Express Checkout Element inline, still
 * PCI-compliant (the sensitive fields are Stripe-hosted internally) but this
 * is our own container, styled to match the site, no "Powered by Stripe"
 * panel chrome, that's a hosted-Checkout-only requirement, not a Payment
 * Element one.
 */
export default function StripePaymentPanel({
  clientSecret,
  orderNumber,
  billing,
}: {
  clientSecret: string;
  orderNumber: string;
  billing?: BillingDetails;
}) {
  return (
    <Elements stripe={getStripe()} options={{ clientSecret, appearance }}>
      <PayForm orderNumber={orderNumber} billing={billing} />
    </Elements>
  );
}

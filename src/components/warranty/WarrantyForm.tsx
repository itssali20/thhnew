"use client";

import { useRef, useState, useTransition } from "react";
import { registerWarranty, claimGuestWarranties } from "@/actions/warranty";
import AuthGateModal from "./AuthGateModal";

const fieldCls =
  "w-full bg-white border border-line-light text-ink placeholder-ink-dim rounded-lg px-4 py-3 text-[15px] focus:outline-none focus:border-gold-ink focus:ring-2 focus:ring-gold-ink/15 transition-colors [color-scheme:light]";

const labelCls =
  "block text-[12px] tracking-[0.14em] uppercase font-semibold text-ink-muted mb-2";

interface Props {
  products: { id: string; name: string; sku: string | null }[];
  isLoggedIn: boolean;
  prefill?: {
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    orderNumber?: string;
  };
}

export default function WarrantyForm({ products, isLoggedIn, prefill }: Props) {
  const formRef = useRef<HTMLFormElement>(null);
  const [selectedName, setSelectedName] = useState("");
  const selectedSku = products.find((p) => p.name === selectedName)?.sku ?? "";
  const [pending, startTransition] = useTransition();
  const [success, setSuccess] = useState(false);
  const [linkedExisting, setLinkedExisting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [gateOpen, setGateOpen] = useState(false);
  const [gatePrefill, setGatePrefill] = useState<{ name?: string; email?: string; phone?: string }>({});
  const [claimed, setClaimed] = useState(false);

  function runSubmit() {
    const form = formRef.current;
    if (!form) return;
    setError(null);
    setFieldErrors({});
    const fd = new FormData(form);

    const first = (fd.get("firstName") as string) ?? "";
    const last = (fd.get("lastName") as string) ?? "";
    setGatePrefill({
      name: [first, last].filter(Boolean).join(" ").trim() || undefined,
      email: (fd.get("email") as string) || undefined,
      phone: (fd.get("phone") as string) || undefined,
    });

    startTransition(async () => {
      const res = await registerWarranty(fd);
      if (res.ok) {
        setSuccess(true);
        setLinkedExisting(res.linkedExisting);
        return;
      }
      if ("fieldErrors" in res) {
        setFieldErrors(res.fieldErrors);
        return;
      }
      setError(res.error);
    });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    runSubmit();
  }

  // The registration already succeeded, this just signs the customer in (or
  // creates an account) and connects it to what was just submitted.
  function handleAuthed() {
    setGateOpen(false);
    startTransition(async () => {
      await claimGuestWarranties();
      setClaimed(true);
    });
  }

  if (success) {
    const showAccountPrompt = !isLoggedIn && !claimed;
    return (
      <div className="text-center py-14 px-6">
        <div className="w-16 h-16 rounded-full bg-emerald-50 ring-1 ring-emerald-200 flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="font-serif text-3xl font-light text-ink mb-3">Product Registered</h2>
        <p className="text-ink-muted text-[15px] leading-relaxed max-w-sm mx-auto mb-7">
          {isLoggedIn
            ? "Your registration has been saved to your account. A confirmation email is on its way, you can view it anytime under My Warranties."
            : claimed
            ? "Your registration is now connected to your account. A confirmation email is on its way."
            : linkedExisting
            ? "We matched this to an existing THH Living account. Sign in to view it under My Warranties, a confirmation email is on its way too."
            : "A confirmation email is on its way. Create a free account to track this (and future orders) under My Warranties."}
        </p>

        {isLoggedIn || claimed ? (
          <a
            href="/account?tab=warranties"
            className="inline-block bg-ink text-white text-[11px] tracking-[0.2em] uppercase font-semibold px-8 py-3.5 rounded-lg hover:bg-gold-ink transition-colors"
          >
            View My Warranties →
          </a>
        ) : showAccountPrompt ? (
          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => setGateOpen(true)}
              className="inline-block bg-ink text-white text-[11px] tracking-[0.2em] uppercase font-semibold px-8 py-3.5 rounded-lg hover:bg-gold-ink transition-colors"
            >
              {linkedExisting ? "Sign In" : "Create Account"}
            </button>
            <a href="/" className="text-[13px] text-ink-muted hover:text-ink transition-colors">
              Maybe later
            </a>
          </div>
        ) : null}

        <AuthGateModal
          open={gateOpen}
          onClose={() => setGateOpen(false)}
          onAuthed={handleAuthed}
          prefill={gatePrefill}
        />
      </div>
    );
  }

  const fe = fieldErrors;

  return (
      <form ref={formRef} onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-[14px] px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="First Name" name="firstName" required error={fe.firstName?.[0]} defaultValue={prefill?.firstName} />
          <Field label="Last Name" name="lastName" required error={fe.lastName?.[0]} defaultValue={prefill?.lastName} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Email Address" name="email" type="email" required error={fe.email?.[0]} defaultValue={prefill?.email} />
          <Field label="Phone Number" name="phone" type="tel" error={fe.phone?.[0]} defaultValue={prefill?.phone} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Order Number" name="orderNumber" required error={fe.orderNumber?.[0]} placeholder="e.g. THH-20240001" defaultValue={prefill?.orderNumber} />
          <Field label="Purchase Date" name="purchaseDate" type="date" required error={fe.purchaseDate?.[0]} />
        </div>

        <div>
          <label htmlFor="productName" className={labelCls}>
            Product Name <span className="text-gold-ink">*</span>
          </label>
          {products.length > 0 ? (
            <div className="relative">
              <select
                id="productName"
                name="productName"
                required
                value={selectedName}
                onChange={(e) => setSelectedName(e.target.value)}
                className={`${fieldCls} appearance-none cursor-pointer pr-11`}
              >
                <option value="" disabled>Select your product…</option>
                {products.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name}
                  </option>
                ))}
                <option value="Other">Other</option>
              </select>
              <input type="hidden" name="sku" value={selectedSku} />
              <svg
                className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gold-ink"
                width="14" height="14" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </div>
          ) : (
            <input
              id="productName"
              name="productName"
              required
              placeholder="Enter product name"
              className={fieldCls}
            />
          )}
          {fe.productName?.[0] && <FieldError msg={fe.productName[0]} />}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Serial Number" name="serialNumber" error={fe.serialNumber?.[0]} placeholder="If applicable" />
          <Field label="Place of Purchase" name="placeOfPurchase" required error={fe.placeOfPurchase?.[0]} placeholder="e.g. thhliving.com, retailer name" />
        </div>

        {!isLoggedIn && (
          <p className="flex items-center gap-2 text-[13px] text-ink-muted bg-ivory-soft border border-line-light rounded-lg px-4 py-3">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-gold-ink shrink-0">
              <rect x="3" y="11" width="18" height="11" rx="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            No account needed to register, signing in just lets you track this under My Warranties.
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="w-full bg-gold-ink hover:bg-ink disabled:opacity-50 disabled:hover:bg-gold-ink text-white text-[12px] tracking-[0.2em] uppercase font-semibold py-4 rounded-lg transition-colors duration-300"
        >
          {pending ? "Registering…" : "Register Product"}
        </button>

        <p className="text-center text-[12px] text-ink-dim">
          By registering you agree to our warranty terms and conditions.
        </p>
      </form>
  );
}

function Field({
  label,
  name,
  type = "text",
  required,
  error,
  placeholder,
  defaultValue,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  error?: string;
  placeholder?: string;
  defaultValue?: string;
}) {
  return (
    <div>
      <label htmlFor={name} className={labelCls}>
        {label} {required && <span className="text-gold-ink">*</span>}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        required={required}
        placeholder={placeholder}
        defaultValue={defaultValue}
        className={fieldCls}
      />
      {error && <FieldError msg={error} />}
    </div>
  );
}

function FieldError({ msg }: { msg: string }) {
  return <p className="mt-1.5 text-[12px] text-red-600">{msg}</p>;
}

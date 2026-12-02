"use client";

import { useState } from "react";
import Image from "next/image";
import { formatPrice } from "@/lib/utils";

/* ─── Static data (replace with cart context in full implementation) ─── */

const cartItems = [
  {
    id: "bubble-glass-wall-sconce",
    name: "Bubble Glass Exterior Wall Sconce",
    variant: "Matte Black / 16 inch",
    price: 119.0,
    image: "/products/bubble-glass-wall-sconce/1.jpg",
  },
  {
    id: "landscape-path-light",
    name: "Landscape Path Light",
    variant: "Matte Black / 12V",
    price: 129.0,
    image: "/products/landscape-path-light/1.jpg",
  },
];

const deliveryOptions = [
  {
    id: "standard",
    label: "Standard Shipping",
    description: "Complimentary standard shipping on eligible orders.",
    price: 0,
  },
  {
    id: "white-glove",
    label: "White Glove Delivery",
    description: "Optional upgrade: assembly and packaging removal included.",
    price: 125.0,
  },
];

/* ─── Shared primitive components ─── */

function RadioCircle({ active }: { active: boolean }) {
  return (
    <span
      className={`w-[15px] h-[15px] rounded-full border flex-shrink-0 flex items-center justify-center transition-colors duration-200 ${
        active ? "border-gold-soft bg-gold-soft" : "border-warm-dim/45"
      }`}
    >
      {active && <span className="w-[5px] h-[5px] rounded-full bg-white" />}
    </span>
  );
}

function SectionDivider() {
  return <div className="h-px bg-hairline" />;
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-[13px] font-light text-warm-white tracking-wide mb-7">
      {children}
    </h2>
  );
}

/* Shared bottom-border input class */
const inputCls =
  "w-full border-b border-hairline bg-transparent py-2.5 text-[12px] font-light text-warm-white placeholder:text-warm-muted/55 focus:outline-none focus:border-gold-soft transition-colors duration-200";

const labelCls =
  "text-[11px] tracking-[0.22em] uppercase font-light text-warm-muted block mb-2";

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className={labelCls}>{label}</label>
      {children}
    </div>
  );
}

/* Visa + MC card brand icons */
function CardBrands() {
  return (
    <div className="flex items-center gap-1.5">
      <div className="border border-hairline/50 rounded-[2px] px-1.5 py-[3px] bg-white">
        <span className="font-sans text-[8px] font-bold tracking-tight text-[#1A1F71]">
          VISA
        </span>
      </div>
      <div className="border border-hairline/50 rounded-[2px] px-1.5 py-[3px] bg-white flex items-center">
        <span className="w-[10px] h-[10px] rounded-full bg-[#EB001B] inline-block" />
        <span className="w-[10px] h-[10px] rounded-full bg-[#F79E1B] inline-block -ml-[5px]" />
      </div>
    </div>
  );
}

/* Lock icon for CTA footer */
function LockIcon() {
  return (
    <svg
      width="9"
      height="11"
      viewBox="0 0 9 11"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="text-warm-muted flex-shrink-0"
      aria-hidden="true"
    >
      <rect x="0.5" y="4.5" width="8" height="6" rx="0.5" />
      <path d="M2.5 4.5v-1.5a2 2 0 014 0v1.5" />
    </svg>
  );
}

/* Trust badge row */
function TrustBadge({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-[18px] h-[18px] rounded-full border border-hairline flex items-center justify-center flex-shrink-0 mt-0.5">
        <svg
          width="8"
          height="6"
          viewBox="0 0 8 6"
          fill="none"
          stroke="#5a5550"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M1 3L3 5.5 7 1" />
        </svg>
      </div>
      <div>
        <p className="text-[11px] tracking-[0.22em] uppercase font-light text-warm-white mb-1">
          {title}
        </p>
        <p className="text-[13px] font-normal text-warm-muted leading-[1.75]">
          {description}
        </p>
      </div>
    </div>
  );
}

/* ─── Main component ─── */

export default function CheckoutContent() {
  /* Contact */
  const [email, setEmail] = useState("");
  const [emailOptIn, setEmailOptIn] = useState(false);

  /* Shipping */
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [address, setAddress] = useState("");
  const [apt, setApt] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");

  /* Options */
  const [delivery, setDelivery] = useState("standard");
  const [payment, setPayment] = useState("credit-card");

  /* Card fields */
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");

  /* Calculations */
  const subtotal = cartItems.reduce((sum, item) => sum + item.price, 0);
  const shippingCost =
    deliveryOptions.find((d) => d.id === delivery)?.price ?? 0;
  const taxes = Math.round(subtotal * 0.07 * 100) / 100;
  const total = subtotal + shippingCost + taxes;

  /* Card number auto-format: XXXX XXXX XXXX XXXX */
  function handleCardNumber(raw: string) {
    const digits = raw.replace(/\D/g, "").slice(0, 16);
    const spaced = digits.replace(/(.{4})/g, "$1 ").trim();
    setCardNumber(spaced);
  }

  /* Expiry auto-format: MM/YY */
  function handleExpiry(raw: string) {
    const digits = raw.replace(/\D/g, "").slice(0, 4);
    setExpiry(digits.length > 2 ? digits.slice(0, 2) + "/" + digits.slice(2) : digits);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="grid grid-cols-1 lg:grid-cols-[1fr_340px] xl:grid-cols-[1fr_370px] gap-10 xl:gap-14 items-start"
    >
      {/* ══════════════════ LEFT: Form ══════════════════ */}
      <div>

        {/* 1. Contact Information */}
        <section className="pb-10">
          <SectionHeading>Contact Information</SectionHeading>

          <div className="mb-6">
            <Field label="Email Address">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@example.com"
                required
                className={inputCls}
              />
            </Field>
          </div>

          <label className="flex items-center gap-3 cursor-pointer group">
            <input
              type="checkbox"
              checked={emailOptIn}
              onChange={(e) => setEmailOptIn(e.target.checked)}
              className="w-3.5 h-3.5 border-hairline rounded-none cursor-pointer accent-gold-soft"
            />
            <span className="text-[11px] font-light text-warm-muted group-hover:text-warm-white transition-colors duration-200">
              Email me with news and offers.
            </span>
          </label>
        </section>

        <SectionDivider />

        {/* 2. Shipping Address */}
        <section className="py-10">
          <SectionHeading>Shipping Address</SectionHeading>

          <div className="grid grid-cols-2 gap-5 mb-7">
            <Field label="First Name">
              <input
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
                className={inputCls}
              />
            </Field>
            <Field label="Last Name">
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
                className={inputCls}
              />
            </Field>
          </div>

          <div className="mb-7">
            <Field label="Address">
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Street address"
                required
                className={inputCls}
              />
            </Field>
          </div>

          <div className="mb-7">
            <Field label="Apartment, Suite, Etc. (Optional)">
              <input
                type="text"
                value={apt}
                onChange={(e) => setApt(e.target.value)}
                className={inputCls}
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-5">
            <Field label="City">
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                required
                className={inputCls}
              />
            </Field>
            <Field label="Postal Code">
              <input
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                required
                className={inputCls}
              />
            </Field>
          </div>
        </section>

        <SectionDivider />

        {/* 3. Delivery Method */}
        <section className="py-10">
          <SectionHeading>Delivery Method</SectionHeading>

          <div className="flex flex-col gap-3">
            {deliveryOptions.map((opt) => {
              const active = delivery === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDelivery(opt.id)}
                  className={`w-full border px-5 py-4 flex items-center gap-4 text-left transition-colors duration-200 ${
                    active
                      ? "border-gold-soft/60"
                      : "border-hairline hover:border-warm-dim/40"
                  }`}
                >
                  <RadioCircle active={active} />
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] tracking-[0.24em] uppercase font-light text-warm-white">
                      {opt.label}
                    </p>
                    <p className="text-[11px] font-light text-warm-muted mt-0.5">
                      {opt.description}
                    </p>
                  </div>
                  <p className="text-[12px] font-light text-warm-white flex-shrink-0">
                    {opt.price === 0 ? "Free" : formatPrice(opt.price)}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        <SectionDivider />

        {/* 4. Payment */}
        <section className="py-10">
          <SectionHeading>Payment</SectionHeading>

          <div className="flex flex-col gap-3">
            {/* Credit Card */}
            <div
              className={`border transition-colors duration-200 ${
                payment === "credit-card" ? "border-gold-soft/60" : "border-hairline"
              }`}
            >
              <button
                type="button"
                onClick={() => setPayment("credit-card")}
                className="w-full px-5 py-4 flex items-center gap-4 text-left"
              >
                <RadioCircle active={payment === "credit-card"} />
                <p className="text-[11px] tracking-[0.24em] uppercase font-light text-warm-white flex-1">
                  Credit Card
                </p>
                <CardBrands />
              </button>

              {/* Expandable card fields */}
              <div
                className={`overflow-hidden transition-all duration-300 ease-in-out ${
                  payment === "credit-card" ? "max-h-48" : "max-h-0"
                }`}
              >
                <div className="border-t border-hairline/50 px-5 pt-5 pb-6 flex flex-col gap-5">
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => handleCardNumber(e.target.value)}
                    placeholder="Card Number"
                    maxLength={19}
                    className={inputCls}
                  />
                  <div className="grid grid-cols-2 gap-5">
                    <input
                      type="text"
                      value={expiry}
                      onChange={(e) => handleExpiry(e.target.value)}
                      placeholder="Expiration Date (MM/YY)"
                      maxLength={5}
                      className={inputCls}
                    />
                    <input
                      type="text"
                      value={cvv}
                      onChange={(e) =>
                        setCvv(e.target.value.replace(/\D/g, "").slice(0, 4))
                      }
                      placeholder="Security Code"
                      className={inputCls}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Apple Pay */}
            <button
              type="button"
              onClick={() => setPayment("apple-pay")}
              className={`w-full border px-5 py-4 flex items-center gap-4 text-left transition-colors duration-200 ${
                payment === "apple-pay"
                  ? "border-gold-soft/60"
                  : "border-hairline hover:border-warm-dim/40"
              }`}
            >
              <RadioCircle active={payment === "apple-pay"} />
              <p className="text-[11px] tracking-[0.24em] uppercase font-light text-warm-white">
                Apple Pay / Digital Wallet
              </p>
            </button>
          </div>
        </section>

        {/* CTA */}
        <div className="pb-12">
          <button
            type="submit"
            className="w-full bg-warm-white text-night text-[11px] tracking-[0.24em] uppercase font-medium py-5 hover:bg-gold-soft transition-colors duration-300"
          >
            Complete Purchase
          </button>

          <div className="flex items-center justify-center gap-2 mt-4">
            <LockIcon />
            <p className="text-[10px] font-light text-warm-muted">
              Encrypted and secure checkout by{" "}
              <span className="text-warm-white">THH LIVING</span> Atelier
            </p>
          </div>
        </div>
      </div>

      {/* ══════════════════ RIGHT: Order Summary ══════════════════ */}
      <aside className="sticky top-8">
        <h2 className="text-[13px] font-light text-warm-white tracking-wide mb-7">
          Order Summary
        </h2>

        {/* Cart items */}
        <div>
          {cartItems.map((item, i) => (
            <div key={item.id}>
              <div className="flex items-start gap-4 py-5">
                {/* Thumbnail */}
                <div className="relative w-[52px] h-[52px] bg-night-card flex-shrink-0 overflow-hidden">
                  <Image
                    src={item.image}
                    alt={item.name}
                    fill
                    className="object-cover"
                    sizes="52px"
                  />
                </div>

                {/* Name + variant */}
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] tracking-[0.24em] uppercase font-light text-warm-white leading-[1.55]">
                    {item.name}
                  </p>
                  <p className="text-[10px] font-light text-warm-muted mt-0.5">
                    {item.variant}
                  </p>
                </div>

                {/* Price */}
                <p className="text-[12px] font-light text-gold-soft flex-shrink-0">
                  {formatPrice(item.price)}
                </p>
              </div>

              {i < cartItems.length - 1 && (
                <div className="h-px bg-hairline" />
              )}
            </div>
          ))}
        </div>

        {/* Totals */}
        <div className="border-t border-hairline pt-5 mt-1 space-y-3.5">
          <div className="flex justify-between items-center">
            <span className="text-[11px] tracking-[0.24em] uppercase font-light text-warm-muted">
              Subtotal
            </span>
            <span className="text-[12px] font-light text-warm-white">
              {formatPrice(subtotal)}
            </span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-[11px] tracking-[0.24em] uppercase font-light text-warm-muted">
              Shipping
            </span>
            <span className="text-[12px] font-light text-warm-white">
              {shippingCost === 0 ? "Free" : formatPrice(shippingCost)}
            </span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-[11px] tracking-[0.24em] uppercase font-light text-warm-muted">
              Estimated Taxes
            </span>
            <span className="text-[12px] font-light text-warm-white">
              {formatPrice(taxes)}
            </span>
          </div>

          {/* Total */}
          <div className="flex justify-between items-center pt-4 border-t border-hairline">
            <span className="text-[11px] tracking-[0.14em] uppercase font-light text-warm-white">
              Total
            </span>
            <span className="text-[15px] font-light text-gold-soft">
              USD {formatPrice(total)}
            </span>
          </div>
        </div>

        {/* Trust badges */}
        <div className="mt-8 flex flex-col gap-5 pt-7 border-t border-hairline">
          <TrustBadge
            title="White Glove Experience"
            description="Our atelier technicians handle every aspect of delivery and professional installation."
          />
          <TrustBadge
            title="Lifetime Material Guarantee"
            description="THH LIVING fixtures are warranted against material defects for the lifetime of the architecture."
          />
        </div>
      </aside>
    </form>
  );
}

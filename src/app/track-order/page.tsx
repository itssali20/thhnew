import type { Metadata } from "next";
import SupportPage from "@/components/support/SupportPage";
import TrackOrderForm from "@/components/support/TrackOrderForm";

export const metadata: Metadata = {
  title: "Track Order, THH Living",
  description:
    "Follow the progress of your THH Living order from atelier to doorstep.",
};

export default function TrackOrderPage() {
  return (
    <SupportPage
      eyebrow="Client Care"
      title="Track Your Order"
      intro="Enter your order number and the email used at checkout to follow your fixture's journey from our atelier to your door."
      ctaTitle="Can't find your order?"
      ctaText="If you've misplaced your order number, our concierge can locate it for you in moments."
      ctaLabel="Contact Concierge"
    >
      <TrackOrderForm />
    </SupportPage>
  );
}

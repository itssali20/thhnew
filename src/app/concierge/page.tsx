import type { Metadata } from "next";
import SupportPage, { InfoBlock } from "@/components/support/SupportPage";

export const metadata: Metadata = {
  title: "Concierge, THH Living",
  description:
    "A dedicated client concierge for personal styling, project specification, and white-glove support across every THH Living commission.",
};

export default function ConciergePage() {
  return (
    <SupportPage
      eyebrow="Client Care"
      title="The Concierge"
      intro="Every THH Living client is paired with a dedicated concierge, a single point of contact who guides you from first inquiry through installation and beyond. Considered, discreet, and entirely at your service."
      ctaTitle="Begin the conversation"
      ctaText="Reach our concierge directly to discuss your space, your timeline, and your vision."
      ctaHref="/contact"
      ctaLabel="Contact Concierge"
    >
      <InfoBlock title="Personal Styling & Specification">
        <p>
          Whether you are selecting a single statement fixture or specifying an
          entire residence, your concierge curates options tailored to your
          architecture, palette, and the way you live in light. We provide
          photometric guidance, finish samples, and considered alternatives, 
          never a catalog dump.
        </p>
      </InfoBlock>

      <InfoBlock title="Trade & Project Support">
        <p>
          For architects and interior designers, the concierge coordinates
          specification documents, IES files, lead-time scheduling, and tiered
          trade pricing. Complex multi-room projects are managed end to end, with
          a single contact accountable for the result.
        </p>
      </InfoBlock>

      <InfoBlock title="White-Glove Aftercare">
        <p>
          Our relationship does not end at delivery. From installation oversight
          to finish maintenance and warranty support, your concierge remains
          available for the lifetime of the piece. One message reaches a person
          who already knows your project.
        </p>
      </InfoBlock>

      <InfoBlock title="How to Reach Us">
        <p>
          Concierge hours are Monday to Saturday, 9am, 7pm ET. Email{" "}
          <span className="text-ink font-medium">info@thhliving.com</span> or
          submit an inquiry and we will respond within one business day.
        </p>
      </InfoBlock>
    </SupportPage>
  );
}

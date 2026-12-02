import type { Metadata } from "next";
import SupportPage, { InfoBlock, InfoList } from "@/components/support/SupportPage";

export const metadata: Metadata = {
  title: "Accessibility, THH Living",
  description:
    "THH Living is committed to making our website usable for everyone. Read our accessibility commitment, the standards we follow, and how to reach us for assistance.",
};

export default function AccessibilityPage() {
  return (
    <SupportPage
      eyebrow="Client Care"
      title="Accessibility"
      intro="THH Living is committed to providing a website that is accessible to the widest possible audience, regardless of technology or ability. We are actively working to increase the accessibility and usability of our website for everyone."
      ctaTitle="Need help using our site?"
      ctaText="If you have difficulty accessing any part of our website, our team is glad to assist and to help you complete your purchase."
      ctaLabel="Contact Support"
    >
      <InfoBlock title="Our Commitment">
        <p>
          We want every visitor to have a refined, effortless experience with THH
          Living. We continually review our site and refine it to improve the
          experience for people who rely on assistive technologies.
        </p>
      </InfoBlock>

      <InfoBlock title="Standards We Work Toward">
        <p>
          We aim to conform to the Web Content Accessibility Guidelines (WCAG) 2.1
          at Level AA. These guidelines explain how to make web content more
          accessible for people with a wide range of abilities, including:
        </p>
        <InfoList
          items={[
            "Visual impairments",
            "Hearing impairments",
            "Motor and mobility limitations",
            "Cognitive and learning differences",
          ]}
        />
      </InfoBlock>

      <InfoBlock title="Measures We Take">
        <InfoList
          items={[
            "Semantic, keyboard-navigable page structure",
            "Descriptive alt text on meaningful imagery",
            "Sufficient color contrast for text and interface elements",
            "Responsive layouts that adapt to phones, tablets and desktops",
            "Clear, consistent navigation and labelling",
          ]}
        />
      </InfoBlock>

      <InfoBlock title="Ongoing Effort">
        <p>
          Accessibility is an ongoing effort, not a one-time project. Some content
          may not yet be fully optimized for every assistive technology, and we are
          continually improving. If you encounter a barrier, we want to hear about
          it so we can address it.
        </p>
      </InfoBlock>

      <InfoBlock title="Contact Us">
        <p>
          If you experience any difficulty accessing content on our website, or have
          a suggestion that would improve your experience, please contact us at{" "}
          <a
            href="mailto:support@thhliving.com"
            className="text-gold-ink font-medium hover:text-ink transition-colors"
          >
            support@thhliving.com
          </a>
          . We welcome your feedback and will make reasonable efforts to assist and
          to provide the information you need through an alternative method.
        </p>
      </InfoBlock>
    </SupportPage>
  );
}

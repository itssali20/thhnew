import type { Metadata } from "next";
import SupportPage, { InfoBlock, InfoList } from "@/components/support/SupportPage";

export const metadata: Metadata = {
  title: "Privacy Policy, THH Living",
  description:
    "How THH Living collects, uses, discloses, and safeguards your personal information when you shop, create an account, or interact with our services.",
};

export default function PrivacyPolicyPage() {
  return (
    <SupportPage
      eyebrow="Legal"
      title="Privacy Policy"
      intro="THH Living respects your privacy and is committed to protecting your personal information. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you visit our website, purchase products, create an account, participate in our membership program, subscribe to marketing communications, or otherwise interact with our services. By using our website, you agree to the practices described in this Privacy Policy."
      ctaTitle="Have a privacy request?"
      ctaText="Contact our privacy team to access, correct, or delete your personal information."
      ctaLabel="Contact Support"
    >
      <p className="text-[13px] tracking-[0.16em] uppercase font-medium text-ink-dim mb-10">
        Last Updated: July 2026
      </p>

      <InfoBlock title="1. Information We Collect">
        <p>We may collect the following categories of information:</p>
        <p>
          <strong className="font-semibold text-ink">Personal Information</strong>
        </p>
        <InfoList
          items={[
            "Full name",
            "Billing address",
            "Shipping address",
            "Email address",
            "Phone number",
            "Account login credentials",
          ]}
        />
        <p>
          <strong className="font-semibold text-ink">Payment Information</strong>{" "}
          Payments are processed through third-party payment providers. THH
          Living does not store full credit card information. Payment processors
          may collect the cardholder name, payment method information, and
          transaction details.
        </p>
        <p>
          <strong className="font-semibold text-ink">Order Information</strong>
        </p>
        <InfoList
          items={[
            "Products purchased",
            "Order history",
            "Membership status",
            "Reward points",
            "Warranty registrations",
          ]}
        />
        <p>
          <strong className="font-semibold text-ink">Technical Information</strong>
        </p>
        <InfoList
          items={[
            "IP address",
            "Browser type",
            "Device information",
            "Operating system",
            "Website usage data",
            "Referral sources",
          ]}
        />
        <p>
          <strong className="font-semibold text-ink">Marketing Information</strong>
        </p>
        <InfoList
          items={[
            "Email preferences",
            "SMS preferences",
            "Product interests",
            "Advertising interactions",
          ]}
        />
      </InfoBlock>

      <InfoBlock title="2. How We Use Your Information">
        <p>We use information to:</p>
        <InfoList
          items={[
            "Process orders",
            "Deliver products",
            "Provide customer support",
            "Manage accounts",
            "Operate membership programs",
            "Process warranty claims",
            "Improve website performance",
            "Personalize shopping experiences",
            "Prevent fraud",
            "Send order notifications",
            "Send promotional communications",
            "Comply with legal obligations",
          ]}
        />
      </InfoBlock>

      <InfoBlock title="3. Membership & Rewards Program">
        <p>When participating in our Membership Program, we may collect:</p>
        <InfoList
          items={[
            "Lifetime spend",
            "Reward points",
            "Membership tier",
            "Redemption history",
            "Referral activity",
          ]}
        />
        <p>
          This information is used solely to operate and improve the rewards
          program.
        </p>
      </InfoBlock>

      <InfoBlock title="4. Warranty Registration">
        <p>
          When customers register products for warranty purposes, we may collect:
        </p>
        <InfoList
          items={[
            "Product information",
            "Purchase date",
            "Order number",
            "Installation information",
            "Contact information",
          ]}
        />
        <p>
          Warranty information is used solely for warranty administration and
          customer support.
        </p>
      </InfoBlock>

      <InfoBlock title="5. Cookies and Tracking Technologies">
        <p>
          THH Living uses cookies and similar technologies. These technologies
          help us:
        </p>
        <InfoList
          items={[
            "Remember user preferences",
            "Improve website performance",
            "Analyze traffic",
            "Measure marketing effectiveness",
            "Personalize content",
          ]}
        />
        <p>Cookies may include:</p>
        <InfoList
          items={[
            "Essential cookies",
            "Performance cookies",
            "Analytics cookies",
            "Advertising cookies",
          ]}
        />
        <p>
          Customers may disable cookies through browser settings, although some
          website functionality may be affected.
        </p>
      </InfoBlock>

      <InfoBlock title="6. Analytics">
        <p>We may use analytics providers including:</p>
        <InfoList
          items={[
            "Google Analytics",
            "Google Tag Manager",
            "Microsoft Clarity",
            "Similar analytics platforms",
          ]}
        />
        <p>
          These tools help us understand how visitors interact with our website.
          Analytics providers may collect pages visited, time spent on site,
          device information, geographic region, and referral sources.
        </p>
      </InfoBlock>

      <InfoBlock title="7. Advertising">
        <p>We may use advertising services including:</p>
        <InfoList
          items={[
            "Google Ads",
            "Google Shopping",
            "Meta Ads (Facebook & Instagram)",
            "Pinterest Ads",
            "YouTube Ads",
            "Other advertising platforms",
          ]}
        />
        <p>
          Advertising technologies may use cookies and tracking pixels to measure
          campaign performance and improve advertising relevance.
        </p>
      </InfoBlock>

      <InfoBlock title="8. Email and SMS Communications">
        <p>
          <strong className="font-semibold text-ink">Transactional communications</strong>{" "}
          order confirmations, shipping notifications, warranty communications,
          and customer service messages.
        </p>
        <p>
          <strong className="font-semibold text-ink">Marketing communications</strong>{" "}
          promotions, product launches, membership benefits, and newsletters.
        </p>
        <p>
          Customers may unsubscribe from marketing communications at any time.
          Transactional messages may still be sent when necessary to complete
          services.
        </p>
      </InfoBlock>

      <InfoBlock title="9. Information Sharing">
        <p>
          THH Living does not sell personal information. We may share information
          with trusted service providers including:
        </p>
        <InfoList
          items={[
            "Payment processors",
            "Shipping carriers",
            "Email providers",
            "Analytics providers",
            "Customer service platforms",
            "Fraud prevention services",
          ]}
        />
        <p>
          These providers are permitted to use information only as necessary to
          perform services on our behalf.
        </p>
      </InfoBlock>

      <InfoBlock title="10. Data Security">
        <p>
          We implement commercially reasonable safeguards designed to protect
          personal information. Security measures may include:
        </p>
        <InfoList
          items={[
            "SSL encryption",
            "Secure hosting",
            "Restricted access controls",
            "Fraud monitoring",
            "Secure payment processing",
          ]}
        />
        <p>
          No method of transmission or storage is completely secure. We cannot
          guarantee absolute security.
        </p>
      </InfoBlock>

      <InfoBlock title="11. Data Retention">
        <p>We retain information only as long as necessary to:</p>
        <InfoList
          items={[
            "Fulfill orders",
            "Provide customer service",
            "Operate warranties",
            "Maintain records",
            "Comply with legal obligations",
          ]}
        />
        <p>Retention periods may vary depending on the type of information.</p>
      </InfoBlock>

      <InfoBlock title="12. California Privacy Rights (CCPA / CPRA)">
        <p>California residents may have the right to:</p>
        <InfoList
          items={[
            "Know what personal information is collected",
            "Access personal information",
            "Request correction of inaccurate information",
            "Request deletion of personal information",
            "Limit certain uses of personal information",
          ]}
        />
        <p>
          THH Living does not sell personal information. California residents may
          submit privacy requests by contacting{" "}
          <a
            href="mailto:support@thhliving.com"
            className="text-gold-ink font-medium hover:text-ink transition-colors"
          >
            support@thhliving.com
          </a>
          .
        </p>
      </InfoBlock>

      <InfoBlock title="13. Children's Privacy">
        <p>
          Our website is not intended for individuals under 13 years of age. We
          do not knowingly collect information from children under 13. If we
          become aware that information has been collected from a child, we will
          take reasonable steps to delete it.
        </p>
      </InfoBlock>

      <InfoBlock title="14. Third-Party Links">
        <p>
          Our website may contain links to third-party websites. THH Living is
          not responsible for the privacy practices or content of external
          websites. Customers should review third-party privacy policies
          independently.
        </p>
      </InfoBlock>

      <InfoBlock title="15. International Users">
        <p>
          THH Living operates primarily within the United States. If you access
          our website from outside the United States, your information may be
          transferred to and processed within the United States.
        </p>
      </InfoBlock>

      <InfoBlock title="16. Changes to This Privacy Policy">
        <p>
          THH Living reserves the right to modify this Privacy Policy at any
          time. Changes become effective upon posting to the website. Continued
          use of the website constitutes acceptance of the updated Privacy
          Policy.
        </p>
      </InfoBlock>

      <InfoBlock title="17. Contact Information">
        <p>
          <strong className="font-semibold text-ink">Privacy Requests</strong>
          <br />
          <a
            href="mailto:support@thhliving.com"
            className="text-gold-ink font-medium hover:text-ink transition-colors"
          >
            support@thhliving.com
          </a>
        </p>
        <p>
          <strong className="font-semibold text-ink">Customer Support</strong>
          <br />
          <a
            href="mailto:support@thhliving.com"
            className="text-gold-ink font-medium hover:text-ink transition-colors"
          >
            support@thhliving.com
          </a>
        </p>
        <p>
          <strong className="font-semibold text-ink">Business Hours</strong>
          <br />
          Monday, Friday, 9:00 AM, 5:00 PM EST
        </p>
      </InfoBlock>
    </SupportPage>
  );
}

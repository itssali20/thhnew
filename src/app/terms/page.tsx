import type { Metadata } from "next";
import Link from "next/link";
import SupportPage, { InfoBlock, InfoList } from "@/components/support/SupportPage";

export const metadata: Metadata = {
  title: "Terms of Service, THH Living",
  description:
    "The Terms of Service governing your use of the THH Living website, products, membership program, and trade program.",
};

const policyLink = "text-gold-ink font-medium hover:text-ink transition-colors";

export default function TermsPage() {
  return (
    <SupportPage
      eyebrow="Legal"
      title="Terms of Service"
      intro="This website is operated by THH Living. By accessing our website, purchasing products, creating an account, participating in our membership program, or using any services offered by THH Living, you agree to be bound by these Terms of Service. If you do not agree to these Terms, you may not access the website or use any services."
      ctaTitle="Questions about these Terms?"
      ctaText="Our support team can help clarify anything in this policy."
      ctaLabel="Contact Support"
    >
      <p className="text-[13px] tracking-[0.16em] uppercase font-medium text-ink-dim mb-10">
        Last Updated: July 2026
      </p>

      <InfoBlock title="Section 1, Eligibility">
        <p>
          You must be at least 18 years old to make purchases through this
          website. By placing an order, you represent and warrant that:
        </p>
        <InfoList
          items={[
            "You are legally authorized to enter into contracts.",
            "All information provided is accurate.",
            "You are using a valid payment method.",
          ]}
        />
      </InfoBlock>

      <InfoBlock title="Section 2, Products">
        <p>
          THH Living specializes in premium lighting, ceiling fans, outdoor
          living products, accessories, and related products. We reserve the
          right to:
        </p>
        <InfoList
          items={[
            "Modify products at any time.",
            "Discontinue products without notice.",
            "Limit product quantities.",
            "Refuse sales to any customer.",
          ]}
        />
        <p>Product availability is not guaranteed.</p>
      </InfoBlock>

      <InfoBlock title="Section 3, Pricing">
        <p>All prices are listed in U.S. Dollars (USD). We reserve the right to:</p>
        <InfoList
          items={[
            "Correct pricing errors.",
            "Change prices without notice.",
            "Cancel orders resulting from pricing mistakes.",
          ]}
        />
        <p>
          If a pricing error occurs after an order is placed, we may contact you
          regarding available options or issue a full refund.
        </p>
      </InfoBlock>

      <InfoBlock title="Section 4, Orders">
        <p>THH Living reserves the right to:</p>
        <InfoList
          items={[
            "Accept or reject any order.",
            "Limit quantities purchased.",
            "Cancel suspicious orders.",
            "Cancel duplicate or fraudulent transactions.",
          ]}
        />
        <p>
          An order confirmation does not constitute final acceptance of an
          order. Orders become final only after shipment confirmation is issued.
        </p>
      </InfoBlock>

      <InfoBlock title="Section 5, Customer Accounts">
        <p>Customers are responsible for:</p>
        <InfoList
          items={[
            "Maintaining account security.",
            "Protecting passwords.",
            "Restricting unauthorized access.",
          ]}
        />
        <p>
          THH Living is not responsible for losses resulting from unauthorized
          use of customer accounts.
        </p>
      </InfoBlock>

      <InfoBlock title="Section 6, Shipping">
        <p>
          Shipping terms are governed by our{" "}
          <Link href="/shipping" className={policyLink}>
            Shipping Policy
          </Link>
          . Estimated shipping dates are estimates only and are not guaranteed
          delivery dates. THH Living shall not be responsible for delays caused
          by carriers, weather events, customs, labor disputes, supply chain
          interruptions, or events beyond our control.
        </p>
      </InfoBlock>

      <InfoBlock title="Section 7, Returns">
        <p>
          Returns are governed by our{" "}
          <Link href="/returns" className={policyLink}>
            Return Policy
          </Link>
          . Products must meet all eligibility requirements before a refund may
          be issued. THH Living reserves the right to inspect returned
          merchandise before approving refunds.
        </p>
      </InfoBlock>

      <InfoBlock title="Section 8, Warranty">
        <p>
          Warranty coverage is governed by our{" "}
          <Link href="/warranty/policy" className={policyLink}>
            Warranty Policy
          </Link>
          . Coverage terms vary by product type and are not universal, 
          consult the Warranty Policy and the specific product page for the
          terms that apply to your purchase. Commercial installations may be
          subject to different warranty terms. Warranty coverage does not
          include labor, installation, removal, or reinstallation costs.
        </p>
      </InfoBlock>

      <InfoBlock title="Section 9, Installation Responsibility">
        <p>
          Customers are responsible for ensuring products are properly
          installed. THH Living recommends professional installation when
          applicable. Improper installation may:
        </p>
        <InfoList
          items={[
            "Void warranty coverage.",
            "Create safety hazards.",
            "Damage products.",
          ]}
        />
        <p>
          THH Living shall not be responsible for damages resulting from
          improper installation.
        </p>
      </InfoBlock>

      <InfoBlock title="Section 10, Membership & Rewards Program">
        <p>
          Participation in the THH Living{" "}
          <Link href="/membership/terms" className={policyLink}>
            Membership Program
          </Link>{" "}
          is voluntary. THH Living reserves the right to:
        </p>
        <InfoList
          items={[
            "Modify benefits.",
            "Modify point values.",
            "Modify tier requirements.",
            "Suspend accounts.",
            "Terminate the program.",
          ]}
        />
        <p>
          Points have no cash value and may not be transferred, sold, or
          exchanged. Store credits, rewards, and points may be adjusted
          following returns, refunds, chargebacks, or suspected abuse.
        </p>
      </InfoBlock>

      <InfoBlock title="Section 11, Trade Program">
        <p>
          Participation in the{" "}
          <Link href="/trade/terms" className={policyLink}>
            Trade Program
          </Link>{" "}
          is subject to approval. THH Living may approve, deny, suspend, or
          terminate Trade Accounts at its sole discretion. Trade pricing and
          benefits are confidential and may not be publicly disclosed.
        </p>
      </InfoBlock>

      <InfoBlock title="Section 12, Promotions">
        <p>
          Promotions, coupons, discounts, gift cards, and special offers are
          subject to separate terms and conditions. THH Living reserves the
          right to:
        </p>
        <InfoList
          items={[
            "Modify promotions.",
            "Cancel promotions.",
            "Refuse promotional misuse.",
          ]}
        />
      </InfoBlock>

      <InfoBlock title="Section 13, Intellectual Property">
        <p>
          All content on this website is owned by THH Living or its licensors.
          Protected content includes:
        </p>
        <InfoList
          items={[
            "Logos",
            "Trademarks",
            "Product images",
            "Product descriptions",
            "Website design",
            "Graphics",
            "Videos",
            "Marketing materials",
          ]}
        />
        <p>
          No content may be copied, reproduced, distributed, or used without
          written permission.
        </p>
      </InfoBlock>

      <InfoBlock title="Section 14, Prohibited Uses">
        <p>You may not:</p>
        <InfoList
          items={[
            "Use the website for unlawful purposes.",
            "Attempt unauthorized access.",
            "Introduce malware or malicious code.",
            "Scrape website content.",
            "Interfere with website functionality.",
            "Misrepresent your identity.",
          ]}
        />
        <p>Violations may result in immediate account termination.</p>
      </InfoBlock>

      <InfoBlock title="Section 15, Disclaimer of Warranties">
        <p>
          Except where expressly stated, all products and services are provided
          on an &ldquo;AS IS&rdquo; and &ldquo;AS AVAILABLE&rdquo; basis. THH
          Living makes no guarantees that:
        </p>
        <InfoList
          items={[
            "The website will be uninterrupted.",
            "The website will be error-free.",
            "All content will always be accurate.",
          ]}
        />
      </InfoBlock>

      <InfoBlock title="Section 16, Limitation of Liability">
        <p>
          To the maximum extent permitted by law, THH Living&apos;s total
          liability shall not exceed the amount paid by the customer for the
          applicable product. THH Living shall not be liable for:
        </p>
        <InfoList
          items={[
            "Indirect damages",
            "Incidental damages",
            "Consequential damages",
            "Special damages",
            "Loss of profits",
            "Loss of revenue",
            "Business interruption",
            "Property damage resulting from misuse or improper installation",
          ]}
        />
      </InfoBlock>

      <InfoBlock title="Section 17, Indemnification">
        <p>
          Customers agree to indemnify and hold harmless THH Living, its owners,
          employees, affiliates, and partners from claims, damages, liabilities,
          expenses, and legal fees arising from:
        </p>
        <InfoList
          items={[
            "Violation of these Terms",
            "Misuse of products",
            "Improper installation",
            "Violation of applicable laws",
          ]}
        />
      </InfoBlock>

      <InfoBlock title="Section 18, Governing Law">
        <p>
          These Terms shall be governed by and interpreted under the laws of the
          State of Florida, United States, without regard to conflict of law
          principles.
        </p>
      </InfoBlock>

      <InfoBlock title="Section 19, Dispute Resolution">
        <p>
          Before initiating legal action, customers agree to first contact THH
          Living and attempt to resolve disputes informally. Any dispute arising
          from these Terms shall be resolved in the courts located in
          Miami-Dade County, Florida.
        </p>
      </InfoBlock>

      <InfoBlock title="Section 20, Severability">
        <p>
          If any provision of these Terms is determined to be invalid or
          unenforceable, the remaining provisions shall remain in full force and
          effect.
        </p>
      </InfoBlock>

      <InfoBlock title="Section 21, Changes to Terms">
        <p>
          THH Living reserves the right to update, modify, or replace these
          Terms at any time. Changes become effective upon posting on the
          website. Continued use of the website constitutes acceptance of
          updated Terms.
        </p>
      </InfoBlock>

      <InfoBlock title="Section 22, Contact Information">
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

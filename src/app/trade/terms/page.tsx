import type { Metadata } from "next";
import Link from "next/link";
import SupportPage, { InfoBlock, InfoList } from "@/components/support/SupportPage";

const policyLink = "text-gold-ink font-medium hover:text-ink transition-colors";

export const metadata: Metadata = {
  title: "Trade Program Terms & Conditions, THH Living",
  description:
    "The official terms of the THH Living Trade Program, eligibility, benefits, discount structure, quotations, payment, warranty, confidentiality, and limitations.",
};

export default function TradeTermsPage() {
  return (
    <SupportPage
      eyebrow="THH Trade"
      title="Trade Program Terms & Conditions"
      intro="The THH Living Trade Program is designed for qualified professionals who purchase products for commercial, residential, hospitality, design, development, and construction projects. The program provides exclusive pricing, project support, early product access, and dedicated account benefits. Participation is subject to approval and these Terms and Conditions."
      ctaTitle="Ready to apply?"
      ctaText="Join the THH Trade Program for preferential pricing, project support, and a dedicated account dashboard."
      ctaHref="/trade"
      ctaLabel="Apply for a Trade Account"
    >
      <p className="text-[13px] tracking-[0.16em] uppercase font-medium text-ink-dim mb-10">
        Last Updated: July 2026
      </p>

      <InfoBlock title="1. Eligible Applicants">
        <p>
          The Trade Program is available to qualified professionals including:
        </p>
        <InfoList
          items={[
            "Interior Designers",
            "Architects",
            "Landscape Architects",
            "Builders",
            "Developers",
            "Contractors",
            "Property Managers",
            "Hospitality Companies",
            "Commercial Buyers",
            "Procurement Professionals",
            "Home Staging Companies",
          ]}
        />
        <p>THH Living reserves the right to approve or deny any application.</p>
      </InfoBlock>

      <InfoBlock title="2. Application Requirements">
        <p>Applicants may be required to provide:</p>
        <InfoList
          items={[
            "Business license",
            "EIN letter",
            "Resale certificate",
            "Company website",
            "Portfolio",
            "Social media presence",
            "Proof of professional status",
          ]}
        />
        <p>Additional documentation may be requested.</p>
      </InfoBlock>

      <InfoBlock title="3. Trade Account Benefits">
        <p>Approved members may receive:</p>
        <InfoList
          items={[
            "Preferred trade pricing",
            "Volume discounts",
            "Project pricing",
            "Dedicated support",
            "Early product access",
            "Priority order processing",
            "Product recommendations",
            "New collection previews",
            "Commercial project assistance",
          ]}
        />
        <p>Benefits may vary based on project size and account activity.</p>
      </InfoBlock>

      <InfoBlock title="4. Trade Discount Structure">
        <p>Trade discounts are confidential. Discounts may vary based on:</p>
        <InfoList
          items={[
            "Product category",
            "Purchase volume",
            "Project size",
            "Annual spend",
            "Promotional programs",
          ]}
        />
        <p>THH Living reserves the right to modify pricing at any time.</p>
      </InfoBlock>

      <InfoBlock title="5. Minimum Purchase Requirements">
        <p>
          THH Living may establish minimum purchase requirements to maintain
          active Trade status. Accounts that remain inactive for extended
          periods may be downgraded or removed from the program.
        </p>
      </InfoBlock>

      <InfoBlock title="6. Commercial Project Quotations">
        <p>Qualified Trade Members may request:</p>
        <InfoList
          items={[
            "Custom quotations",
            "Project pricing",
            "Volume pricing",
            "Multi-property pricing",
            "Hospitality pricing",
          ]}
        />
        <p>Quotes are valid only for the period specified on the quotation.</p>
      </InfoBlock>

      <InfoBlock title="7. Payment Terms">
        <p>Unless otherwise approved in writing:</p>
        <InfoList
          items={[
            "Payment is due at checkout.",
            "Credit terms are not automatically provided.",
            "Deposits may be required for special orders.",
          ]}
        />
        <p>THH Living reserves the right to modify payment requirements.</p>
      </InfoBlock>

      <InfoBlock title="8. Shipping & Delivery">
        <p>
          Trade orders are subject to the THH Living{" "}
          <Link href="/shipping" className={policyLink}>
            Shipping Policy
          </Link>
          . Large commercial projects may require:
        </p>
        <InfoList
          items={[
            "Freight delivery",
            "Liftgate service",
            "Scheduled delivery",
            "White glove service",
          ]}
        />
        <p>Additional fees may apply.</p>
      </InfoBlock>

      <InfoBlock title="9. Returns">
        <p>
          Trade purchases are subject to the THH Living{" "}
          <Link href="/returns" className={policyLink}>
            Return Policy
          </Link>
          . Custom project orders, volume orders, special orders, and
          made-to-order products may be non-returnable. Project-specific return
          terms may apply.
        </p>
      </InfoBlock>

      <InfoBlock title="10. Warranty">
        <p>
          Trade purchases are subject to THH Living{" "}
          <Link href="/warranty/policy" className={policyLink}>
            Warranty Terms
          </Link>
          . Coverage for commercial installations varies by product type and
          will be confirmed in writing at the time of quote or order.
          Warranty coverage excludes labor, installation, removal, and
          reinstallation costs.
        </p>
      </InfoBlock>

      <InfoBlock title="11. Project Support">
        <p>THH Living may provide:</p>
        <InfoList
          items={[
            "Product guidance",
            "Specification assistance",
            "Product recommendations",
            "Technical documentation",
          ]}
        />
        <p>
          Such assistance is informational only. Final product selection remains
          the responsibility of the Trade Member.
        </p>
      </InfoBlock>

      <InfoBlock title="12. Marketing Materials">
        <p>Approved Trade Members may receive access to:</p>
        <InfoList
          items={[
            "Product photography",
            "Marketing materials",
            "Product specifications",
            "Installation guides",
          ]}
        />
        <p>These materials remain the property of THH Living.</p>
      </InfoBlock>

      <InfoBlock title="13. Confidentiality">
        <p>
          Trade pricing, project pricing, and negotiated discounts are
          confidential. Trade Members agree not to:
        </p>
        <InfoList
          items={[
            "Publish pricing",
            "Share pricing with competitors",
            "Disclose confidential commercial terms",
          ]}
        />
        <p>
          Unauthorized disclosure may result in termination from the program.
        </p>
      </InfoBlock>

      <InfoBlock title="14. Account Termination">
        <p>THH Living may suspend or terminate Trade Accounts for:</p>
        <InfoList
          items={[
            "Fraud",
            "Abuse",
            "Misrepresentation",
            "Non-payment",
            "Violation of these Terms",
          ]}
        />
        <p>Termination may occur without prior notice.</p>
      </InfoBlock>

      <InfoBlock title="15. Intellectual Property">
        <p>
          All trademarks, logos, product images, designs, specifications, and
          marketing materials remain the exclusive property of THH Living.
          Participation in the Trade Program does not grant ownership rights.
        </p>
      </InfoBlock>

      <InfoBlock title="16. Limitation of Liability">
        <p>
          To the maximum extent permitted by law, THH Living&apos;s liability
          shall not exceed the amount paid for the applicable products. THH
          Living shall not be liable for:
        </p>
        <InfoList
          items={[
            "Lost profits",
            "Project delays",
            "Lost business opportunities",
            "Labor expenses",
            "Contractor expenses",
            "Consequential damages",
          ]}
        />
      </InfoBlock>

      <InfoBlock title="17. Governing Law">
        <p>
          These Terms are governed by the laws of the State of Florida. Any
          disputes shall be resolved exclusively in Miami-Dade County, Florida.
        </p>
      </InfoBlock>

      <InfoBlock title="18. Changes to the Program">
        <p>THH Living reserves the right to:</p>
        <InfoList
          items={[
            "Modify benefits",
            "Modify pricing",
            "Modify requirements",
            "Suspend the program",
            "Terminate the program",
          ]}
        />
        <p>These changes may occur at any time without prior notice.</p>
      </InfoBlock>

      <InfoBlock title="19. Contact Information">
        <p>
          <strong className="font-semibold text-ink">THH Living Trade Program</strong>
        </p>
        <p>
          <strong className="font-semibold text-ink">Trade Sales</strong>
          <br />
          <a
            href="mailto:trade@thhliving.com"
            className="text-gold-ink font-medium hover:text-ink transition-colors"
          >
            trade@thhliving.com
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

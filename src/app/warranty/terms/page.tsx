import type { Metadata } from "next";
import Link from "next/link";
import SupportPage, { InfoBlock, InfoList } from "@/components/support/SupportPage";

export const metadata: Metadata = {
  title: "Warranty Registration Program Terms, THH Living",
  description:
    "The official terms of the THH Living Warranty Registration Program, eligibility, registration, benefits, claims, exclusions, and limitations.",
};

export default function WarrantyTermsPage() {
  return (
    <SupportPage
      eyebrow="Client Care"
      title="Warranty Registration Program Terms"
      intro="THH Living offers a Warranty Registration Program designed to simplify product support, expedite warranty claims, and provide customers with access to exclusive ownership benefits. Registration is voluntary but strongly recommended, it helps us verify ownership, streamline support, and provide faster service."
      ctaTitle="Ready to register?"
      ctaText="Register your product to activate faster claims processing, ownership verification, and priority support."
      ctaHref="/warranty"
      ctaLabel="Register Your Product"
    >
      <p className="text-[13px] tracking-[0.16em] uppercase font-medium text-ink-dim mb-10">
        Last Updated: July 2026
      </p>

      <InfoBlock title="1. Eligibility">
        <p>Warranty registration is available to:</p>
        <InfoList
          items={[
            "Original purchasers of THH Living products",
            "Residential customers",
            "Approved Trade Program customers",
            "Commercial customers",
          ]}
        />
        <p>Products must be purchased from:</p>
        <InfoList
          items={[
            "The THH Living website",
            "Authorized THH Living retailers",
            "Authorized THH Living distributors",
          ]}
        />
        <p>Products purchased through unauthorized sellers may not qualify.</p>
      </InfoBlock>

      <InfoBlock title="2. Registration Period">
        <p>
          Customers are encouraged to register products within 90 days of
          purchase. Registration remains available after 90 days but may require
          additional verification.
        </p>
      </InfoBlock>

      <InfoBlock title="3. Registration Information">
        <p>Customers may be required to provide:</p>
        <InfoList
          items={[
            "Full name",
            "Email address",
            "Phone number",
            "Shipping address",
            "Order number",
            "Purchase date",
            "Product model number",
            "Product serial number (if applicable)",
          ]}
        />
        <p>Customers may also upload:</p>
        <InfoList
          items={["Purchase receipt", "Product photos", "Installation photos"]}
        />
      </InfoBlock>

      <InfoBlock title="4. Benefits of Registration">
        <p>Registered customers may receive:</p>
        <InfoList
          items={[
            "Faster warranty claims processing",
            "Ownership verification",
            "Product support priority",
            "Product safety notifications",
            "Product update notifications",
            "Exclusive member promotions",
            "Extended product documentation access",
          ]}
        />
        <p>Benefits may change without notice.</p>
      </InfoBlock>

      <InfoBlock title="5. Warranty Coverage">
        <p>
          Registration does not extend warranty coverage. Warranty coverage
          remains subject to our{" "}
          <Link
            href="/warranty/policy"
            className="text-gold-ink font-medium hover:text-ink transition-colors"
          >
            Warranty Policy
          </Link>
          , Terms of Service, and any product-specific warranty terms. The
          standard warranty period begins on the original purchase date.
        </p>
      </InfoBlock>

      <InfoBlock title="6. Ownership Verification">
        <p>THH Living reserves the right to verify:</p>
        <InfoList
          items={[
            "Product ownership",
            "Purchase source",
            "Purchase date",
            "Product authenticity",
          ]}
        />
        <p>Additional documentation may be requested.</p>
      </InfoBlock>

      <InfoBlock title="7. Product Transfers">
        <p>
          The THH Living 5-Year Warranty is non-transferable unless otherwise
          required by applicable law. Warranty coverage generally applies only
          to the original purchaser.
        </p>
      </InfoBlock>

      <InfoBlock title="8. Warranty Claim Process">
        <p>
          To submit a warranty claim, customers may be required to provide:
        </p>
        <InfoList
          items={[
            "Warranty registration information",
            "Proof of purchase",
            "Product photos",
            "Video documentation",
            "A description of the issue",
          ]}
        />
        <p>
          THH Living may request additional information before approving a
          claim.
        </p>
      </InfoBlock>

      <InfoBlock title="9. Claim Resolution Options">
        <p>
          At THH Living&apos;s sole discretion, approved claims may be resolved
          through:
        </p>
        <InfoList
          items={[
            "Replacement parts",
            "Product repair support",
            "Product replacement",
            "Equivalent product replacement",
            "Store credit",
          ]}
        />
        <p>
          The selected remedy shall be the customer&apos;s exclusive remedy
          under the warranty.
        </p>
      </InfoBlock>

      <InfoBlock title="10. Exclusions">
        <p>Warranty registration does not cover:</p>
        <InfoList
          items={[
            "Improper installation",
            "Improper wiring",
            "Misuse",
            "Abuse",
            "Accidental damage",
            "Water damage",
            "Cosmetic damage",
            "Normal wear and tear",
            "Unauthorized modifications",
            "Commercial use beyond coverage terms",
            "Labor costs",
            "Removal costs",
            "Reinstallation costs",
          ]}
        />
      </InfoBlock>

      <InfoBlock title="11. Product Safety Notifications">
        <p>
          Registered customers may receive important safety notices regarding:
        </p>
        <InfoList
          items={[
            "Product updates",
            "Safety advisories",
            "Product improvements",
            "Product recalls",
          ]}
        />
        <p>
          THH Living may contact customers using the information provided during
          registration.
        </p>
      </InfoBlock>

      <InfoBlock title="12. Privacy">
        <p>
          Information collected through the Warranty Registration Program is
          governed by the THH Living Privacy Policy. Registration information may
          be used for:
        </p>
        <InfoList
          items={[
            "Warranty administration",
            "Product support",
            "Safety notifications",
            "Customer service",
          ]}
        />
        <p>
          THH Living does not sell customer warranty registration information.
        </p>
      </InfoBlock>

      <InfoBlock title="13. Fraud Prevention">
        <p>THH Living reserves the right to deny warranty claims involving:</p>
        <InfoList
          items={[
            "False information",
            "Fraudulent documentation",
            "Counterfeit products",
            "Unauthorized resellers",
            "Misrepresentation",
          ]}
        />
        <p>
          Fraudulent claims may result in permanent denial of warranty benefits.
        </p>
      </InfoBlock>

      <InfoBlock title="14. Limitation of Liability">
        <p>
          To the maximum extent permitted by law, THH Living&apos;s liability
          shall not exceed the original purchase price of the product. THH
          Living shall not be liable for:
        </p>
        <InfoList
          items={[
            "Labor costs",
            "Contractor fees",
            "Electrician fees",
            "Project delays",
            "Lost profits",
            "Consequential damages",
            "Incidental damages",
          ]}
        />
      </InfoBlock>

      <InfoBlock title="15. Changes to the Program">
        <p>
          THH Living reserves the right to modify, suspend, or terminate the
          Warranty Registration Program at any time. Such changes shall not
          affect warranty claims already approved.
        </p>
      </InfoBlock>

      <InfoBlock title="16. Governing Law">
        <p>
          These Terms shall be governed by the laws of the State of Florida. Any
          disputes shall be resolved exclusively in Miami-Dade County, Florida.
        </p>
      </InfoBlock>

      <InfoBlock title="17. Contact Information">
        <p>
          <strong className="font-semibold text-ink">Warranty Department</strong>
          <br />
          <a
            href="mailto:warranty@thhliving.com"
            className="text-gold-ink font-medium hover:text-ink transition-colors"
          >
            warranty@thhliving.com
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

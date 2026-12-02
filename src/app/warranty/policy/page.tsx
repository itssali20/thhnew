import type { Metadata } from "next";
import SupportPage, { InfoBlock, InfoList } from "@/components/support/SupportPage";
import { getAllWarrantyTerms, WARRANTY_PRODUCT_TYPES, getDefaultWarrantyTerm } from "@/lib/warranty-terms";

export const metadata: Metadata = {
  title: "5-Year Warranty, THH Living",
  description:
    "The THH Living 5-Year Warranty, coverage by product type, exclusions, claims, and limitation of liability.",
};

export default async function WarrantyPolicyPage() {
  const [rows, defaultTerm] = await Promise.all([getAllWarrantyTerms(), getDefaultWarrantyTerm()]);
  const byType = new Map(rows.map((r) => [r.productType, r]));
  const coverageByType = WARRANTY_PRODUCT_TYPES.filter((t) => t.slug !== "default").map((t) => {
    const row = byType.get(t.slug);
    return { name: t.name, label: row?.label ?? defaultTerm.label, text: row?.text ?? defaultTerm.text };
  });

  return (
    <SupportPage
      eyebrow="Client Care"
      title={defaultTerm.label}
      intro={`THH Living products are backed by a 5-Year Warranty from the original purchase date, covering defects in materials, manufacturing, and workmanship under normal use. ${defaultTerm.text}`}
      ctaTitle="Register your product"
      ctaText="Registering activates faster claims processing and priority support. It takes just a minute."
      ctaHref="/warranty"
      ctaLabel="Register Your Product"
    >
      <InfoBlock title="Coverage by Product Type">
        <p>
          Warranty terms vary by product type. The current terms for each type
          are listed below, always refer to the specific product page for
          the coverage that applies to your purchase.
        </p>
        <div className="mt-4 space-y-4">
          {coverageByType.map((c) => (
            <div key={c.name} className="border-l-2 border-gold-ink/40 pl-4">
              <p className="text-[13px] font-semibold text-ink uppercase tracking-[0.08em]">
                {c.name}, {c.label}
              </p>
              <p className="text-[14px] text-ink-muted mt-1">{c.text}</p>
            </div>
          ))}
        </div>
      </InfoBlock>

      <InfoBlock title="What We May Provide">
        <p>At THH Living&apos;s sole discretion, warranty service may include:</p>
        <InfoList
          items={[
            "Replacement parts",
            "Product repair assistance",
            "Product replacement",
            "Store credit",
            "Equivalent replacement model",
          ]}
        />
      </InfoBlock>

      <InfoBlock title="Warranty Exclusions">
        <p>The warranty does not cover:</p>
        <InfoList
          items={[
            "Improper installation",
            "Improper wiring",
            "Electrical surges",
            "Voltage fluctuations",
            "Lightning strikes",
            "Water intrusion caused by installation errors",
            "Misuse",
            "Abuse",
            "Neglect",
            "Accidental damage",
            "Cosmetic wear",
            "Normal wear and tear",
            "Unauthorized repairs",
            "Unauthorized modifications",
            "Acts of nature",
            "Commercial use beyond stated coverage",
          ]}
        />
      </InfoBlock>

      <InfoBlock title="Labor Exclusion">
        <p>The warranty covers products only. The warranty does not cover:</p>
        <InfoList
          items={[
            "Labor costs",
            "Electrician fees",
            "Contractor fees",
            "Installation costs",
            "Removal costs",
            "Reinstallation costs",
            "Project delays",
          ]}
        />
      </InfoBlock>

      <InfoBlock title="Warranty Claims">
        <p>To submit a warranty claim, customers must provide:</p>
        <InfoList
          items={[
            "Order number",
            "Proof of purchase",
            "Photos or videos showing the issue",
            "Product information",
          ]}
        />
        <p>
          THH Living reserves the right to inspect or request return of defective
          merchandise before approving a claim. To start a claim, email{" "}
          <a
            href="mailto:warranty@thhliving.com"
            className="text-gold-ink font-medium hover:text-ink transition-colors"
          >
            warranty@thhliving.com
          </a>
          .
        </p>
      </InfoBlock>

      <InfoBlock title="Limitation of Liability">
        <p>
          To the maximum extent permitted by law, THH Living&apos;s total
          liability shall never exceed the original purchase price paid for the
          product. THH Living shall not be liable for:
        </p>
        <InfoList
          items={[
            "Indirect damages",
            "Consequential damages",
            "Incidental damages",
            "Special damages",
            "Lost profits",
            "Business interruption",
            "Property damage arising from improper installation or misuse",
          ]}
        />
      </InfoBlock>

      <InfoBlock title="Contact">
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

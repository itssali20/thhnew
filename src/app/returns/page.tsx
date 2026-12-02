import type { Metadata } from "next";
import Link from "next/link";
import SupportPage, { InfoBlock, InfoList } from "@/components/support/SupportPage";

export const metadata: Metadata = {
  title: "Return Policy, THH Living",
  description:
    "THH Living 30-day return policy, return window, authorization (RMA), non-returnable items, return shipping, and refund processing.",
};

export default function ReturnsPage() {
  return (
    <SupportPage
      eyebrow="Client Care"
      title="Return Policy"
      intro="Customers may request a return within 30 days of receiving their order. Below are the conditions, the authorization process, and how refunds are handled."
      ctaTitle="Ready to start a return?"
      ctaText="Open a delivered order from your account and choose “Return or replace items,” or contact our support team for a Return Merchandise Authorization."
      ctaHref="/account?tab=orders"
      ctaLabel="Start a Return"
    >
      <InfoBlock title="30-Day Return Window">
        <p>
          Customers may request a return within 30 days of receiving their order.
          Returned products must be:
        </p>
        <InfoList
          items={[
            "Unused",
            "Uninstalled",
            "In original packaging",
            "In resalable condition",
            "Complete with all accessories, manuals, mounting hardware, remotes, and components",
          ]}
        />
      </InfoBlock>

      <InfoBlock title="Return Authorization (RMA)">
        <p>
          All returns require a Return Merchandise Authorization (RMA). Returns
          shipped without prior authorization may be refused. To request an RMA,
          email{" "}
          <a
            href="mailto:support@thhliving.com"
            className="text-gold-ink font-medium hover:text-ink transition-colors"
          >
            support@thhliving.com
          </a>
          .
        </p>
      </InfoBlock>

      <InfoBlock title="Non-Returnable Products">
        <p>The following items are not eligible for return:</p>
        <InfoList
          items={[
            "Installed products",
            "Used products",
            "Custom-made products",
            "Made-to-order products",
            "Clearance items",
            "Final sale items",
            "Gift cards",
            "Products with missing components",
            "Products damaged by misuse or improper installation",
          ]}
        />
      </InfoBlock>

      <InfoBlock title="Ceiling Fans & Electrical Products">
        <p>
          All ceiling fans, lighting fixtures, transformers, controllers, and
          electrical products must be inspected before installation. Products
          that have been installed, wired, mounted, assembled, or modified are no
          longer eligible for standard return. Professional installation is
          recommended.
        </p>
      </InfoBlock>

      <InfoBlock title="Return Shipping">
        <p>
          <strong className="font-semibold text-ink">Customer preference returns</strong>{" "}
          for example, ordered the wrong item, no longer needed, changed mind,
          or ordered the incorrect size, the customer is responsible for return
          shipping costs.
        </p>
        <p>
          <strong className="font-semibold text-ink">Defective, damaged, or incorrect items</strong>{" "}
          if the item arrives defective, damaged, or incorrect, THH Living will
          provide a prepaid return label, replacement product, replacement part,
          or alternative resolution at our discretion.
        </p>
      </InfoBlock>

      <InfoBlock title="Refund Processing">
        <p>
          Refunds are issued after inspection and approval of returned
          merchandise. Refund processing time is 5 to 10 business days, issued to
          the original payment method.
        </p>
        <p>
          Shipping charges, expedited shipping fees, and freight charges are
          non-refundable unless the return results from our error.
        </p>
      </InfoBlock>

      <InfoBlock title="Rewards, Store Credit & Membership">
        <p>
          If an order is refunded, canceled, or returned, earned points may be
          removed, membership progress may be adjusted, store credit may be
          reversed, and tier qualification may be recalculated. See the{" "}
          <Link
            href="/membership/terms"
            className="text-gold-ink font-medium hover:text-ink transition-colors"
          >
            Membership &amp; Rewards Program Terms
          </Link>{" "}
          for details.
        </p>
      </InfoBlock>

      <InfoBlock title="Warranty">
        <p>
          Defects covered by our warranty are handled separately from returns.
          See the{" "}
          <Link
            href="/warranty/policy"
            className="text-gold-ink font-medium hover:text-ink transition-colors"
          >
            5-Year Warranty
          </Link>{" "}
          for coverage details, or{" "}
          <Link
            href="/warranty"
            className="text-gold-ink font-medium hover:text-ink transition-colors"
          >
            register your product
          </Link>
          .
        </p>
      </InfoBlock>
    </SupportPage>
  );
}

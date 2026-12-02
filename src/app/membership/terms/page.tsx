import type { Metadata } from "next";
import SupportPage, { InfoBlock, InfoList } from "@/components/support/SupportPage";

export const metadata: Metadata = {
  title: "Membership & Rewards Program Terms, THH Living",
  description:
    "The official terms of the THH Living Membership & Rewards Program, eligibility, tiers, points, redemption, store credit, and program policies.",
};

export default function MembershipTermsPage() {
  return (
    <SupportPage
      eyebrow="Private Client"
      title="Membership & Rewards Program Terms"
      intro="The THH Living Membership & Rewards Program is designed to reward loyal customers and provide access to exclusive benefits, member-only experiences, early product access, and premium rewards. Participation is voluntary and subject to these Terms. By enrolling in the Program, customers agree to these Membership & Rewards Terms."
      ctaTitle="Ready to begin?"
      ctaText="Every client starts as a Member and rises with lifetime spend. Create your account to start earning."
      ctaHref="/membership"
      ctaLabel="Explore Membership"
    >
      <p className="text-[13px] tracking-[0.16em] uppercase font-medium text-ink-dim mb-10">
        Last Updated: July 2026
      </p>

      <InfoBlock title="1. Eligibility">
        <p>Participation is available to:</p>
        <InfoList
          items={[
            "Individuals 18 years or older",
            "Customers with a valid THH Living account",
            "Residents of eligible service areas",
          ]}
        />
        <p>
          Business accounts, Trade Accounts, resellers, distributors, and
          wholesale accounts may be excluded from certain rewards benefits.
        </p>
      </InfoBlock>

      <InfoBlock title="2. Membership Tiers">
        <p>
          <strong className="font-semibold text-ink">Tier 1, Member</strong>
          <br />
          Requirement: Account registration.
        </p>
        <InfoList
          items={[
            "Earn 1 point per $1 spent",
            "Access to standard rewards",
            "Access to public collections",
          ]}
        />
        <p>
          <strong className="font-semibold text-ink">Tier 2, Preferred</strong>
          <br />
          Requirement: $500 lifetime spend.
        </p>
        <InfoList
          items={[
            "Earn 1.25 points per $1 spent",
            "Early access to selected launches",
            "Preferred-only promotions",
          ]}
        />
        <p>
          <strong className="font-semibold text-ink">Tier 3, Elite</strong>
          <br />
          Requirement: $2,500 lifetime spend.
        </p>
        <InfoList
          items={[
            "Earn 1.5 points per $1 spent",
            "Access to exclusive collections",
            "Priority member offers",
            "VIP product launches",
          ]}
        />
        <p>
          <strong className="font-semibold text-ink">Tier 4, Black Elite</strong>
          <br />
          Requirement: $10,000 lifetime spend.
        </p>
        <InfoList
          items={[
            "Earn 2 points per $1 spent",
            "Highest membership level",
            "Concierge-level customer support",
            "Exclusive Black Elite product access",
            "Priority release access",
          ]}
        />
      </InfoBlock>

      <InfoBlock title="3. VIP Status Badges">
        <p>Membership badges may be displayed throughout the website.</p>
        <InfoList
          items={[
            "Member, Silver Badge",
            "Preferred, Gold Badge",
            "Elite, Premium Gold Badge",
            "Black Elite, Black & Gold Badge",
          ]}
        />
        <p>
          Badges are for identification purposes only and have no cash value.
        </p>
      </InfoBlock>

      <InfoBlock title="4. Earning Points">
        <p>Points are earned through qualifying purchases. Standard rate:</p>
        <InfoList
          items={[
            "Member: 1 point per $1 spent",
            "Preferred: 1.25 points per $1 spent",
            "Elite: 1.5 points per $1 spent",
            "Black Elite: 2 points per $1 spent",
          ]}
        />
        <p>
          Points may also be earned through promotional activities including
          account creation, product reviews, referrals, bonus campaigns, and
          membership promotions. THH Living reserves the right to modify earning
          rates at any time.
        </p>
      </InfoBlock>

      <InfoBlock title="5. Point Redemption">
        <p>Points may be redeemed for store credit. Current redemption values:</p>
        <InfoList
          items={[
            "500 points = $25 store credit",
            "1,000 points = $60 store credit",
            "2,000 points = $150 store credit",
          ]}
        />
        <p>
          THH Living reserves the right to modify redemption values at any time.
          Points have no cash value and cannot be redeemed for cash.
        </p>
      </InfoBlock>

      <InfoBlock title="6. Store Credit">
        <p>Store credit:</p>
        <InfoList
          items={[
            "May only be used at THH Living.",
            "Cannot be exchanged for cash.",
            "Cannot be transferred to another account.",
            "Cannot be sold or gifted.",
          ]}
        />
        <p>
          Store credit may be combined with promotions unless otherwise stated.
        </p>
      </InfoBlock>

      <InfoBlock title="7. Lifetime Spend">
        <p>Lifetime Spend includes:</p>
        <InfoList items={["Completed purchases", "Successfully processed transactions"]} />
        <p>Lifetime Spend excludes:</p>
        <InfoList
          items={[
            "Taxes",
            "Shipping charges",
            "Refunded purchases",
            "Canceled orders",
            "Chargebacks",
          ]}
        />
        <p>THH Living reserves the right to recalculate Lifetime Spend at any time.</p>
      </InfoBlock>

      <InfoBlock title="8. Membership Upgrades">
        <p>
          Membership levels are upgraded automatically when the customer reaches
          the required Lifetime Spend threshold. Customers may receive:
        </p>
        <InfoList
          items={["Bonus points", "Upgrade notifications", "New benefits access"]}
        />
        <p>Tier upgrades are subject to verification.</p>
      </InfoBlock>

      <InfoBlock title="9. Membership Status">
        <p>
          Membership status is a privilege granted by THH Living. THH Living
          reserves the right to:
        </p>
        <InfoList
          items={[
            "Upgrade accounts",
            "Downgrade accounts",
            "Suspend accounts",
            "Terminate accounts",
          ]}
        />
        <p>when abuse, fraud, or violations are suspected.</p>
      </InfoBlock>

      <InfoBlock title="10. Referral Program">
        <p>
          Referral rewards may be offered from time to time. Referral abuse is
          prohibited. Examples include:
        </p>
        <InfoList
          items={[
            "Self-referrals",
            "Fake accounts",
            "Multiple accounts controlled by the same person",
            "Fraudulent transactions",
          ]}
        />
        <p>
          THH Living reserves the right to remove referral rewards obtained
          through abuse.
        </p>
      </InfoBlock>

      <InfoBlock title="11. Returns & Refunds">
        <p>
          If an order is refunded, canceled, disputed, or returned, THH Living
          may:
        </p>
        <InfoList
          items={[
            "Remove earned points",
            "Reverse store credit",
            "Adjust Lifetime Spend",
            "Recalculate membership tier",
          ]}
        />
        <p>
          Membership benefits obtained through refunded purchases may be revoked.
        </p>
      </InfoBlock>

      <InfoBlock title="12. Exclusive Product Access">
        <p>Certain products may be restricted to:</p>
        <InfoList
          items={["Preferred Members", "Elite Members", "Black Elite Members"]}
        />
        <p>
          Product eligibility may change at any time. THH Living does not
          guarantee future availability of exclusive products.
        </p>
      </InfoBlock>

      <InfoBlock title="13. Personalized Recommendations">
        <p>THH Living may use:</p>
        <InfoList
          items={[
            "Purchase history",
            "Browsing behavior",
            "Membership level",
            "Product preferences",
          ]}
        />
        <p>
          to provide personalized recommendations and offers. Participation in
          personalized recommendations is subject to the Privacy Policy.
        </p>
      </InfoBlock>

      <InfoBlock title="14. Program Modifications">
        <p>THH Living reserves the right to:</p>
        <InfoList
          items={[
            "Modify benefits",
            "Modify point values",
            "Modify tier requirements",
            "Modify promotions",
            "Add or remove rewards",
          ]}
        />
        <p>These changes may occur without prior notice.</p>
      </InfoBlock>

      <InfoBlock title="15. Program Termination">
        <p>
          THH Living may suspend or terminate the Membership Program at any time.
          In the event of termination:
        </p>
        <InfoList
          items={[
            "Points may expire",
            "Store credits may expire",
            "Benefits may be discontinued",
          ]}
        />
        <p>unless otherwise required by law.</p>
      </InfoBlock>

      <InfoBlock title="16. Fraud & Abuse">
        <p>
          THH Living may investigate any activity that appears fraudulent,
          abusive, or inconsistent with the intent of the Program. Fraudulent
          activity may result in:
        </p>
        <InfoList
          items={[
            "Loss of points",
            "Loss of membership status",
            "Account suspension",
            "Account termination",
          ]}
        />
      </InfoBlock>

      <InfoBlock title="17. Limitation of Liability">
        <p>
          Membership benefits, points, badges, rewards, and store credits are
          promotional in nature. THH Living shall not be liable for:
        </p>
        <InfoList
          items={[
            "Lost rewards",
            "System errors",
            "Program interruptions",
            "Benefit changes",
            "Membership status changes",
          ]}
        />
      </InfoBlock>

      <InfoBlock title="18. Governing Law">
        <p>
          These Terms shall be governed by the laws of the State of Florida. Any
          disputes shall be resolved in Miami-Dade County, Florida.
        </p>
      </InfoBlock>

      <InfoBlock title="19. Contact">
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
          <strong className="font-semibold text-ink">Rewards Support</strong>
          <br />
          <a
            href="mailto:rewards@thhliving.com"
            className="text-gold-ink font-medium hover:text-ink transition-colors"
          >
            rewards@thhliving.com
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

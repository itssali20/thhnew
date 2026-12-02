import type { Metadata } from "next";
import SupportPage, { InfoBlock, InfoList } from "@/components/support/SupportPage";
import { getActiveShippingMessage } from "@/lib/shipping-message";

export const metadata: Metadata = {
  title: "Shipping Policy, THH Living",
  description:
    "THH Living shipping coverage, order processing, delivery estimates, and delivery inspection for outdoor lighting, fans, and controls.",
};

export default async function ShippingPage() {
  const shippingMessage = await getActiveShippingMessage();

  return (
    <SupportPage
      eyebrow="Client Care"
      title="Shipping Policy"
      intro={`THH Living currently ships within the 48 contiguous United States. ${shippingMessage}. Below is everything you need to know about coverage, timelines, and how your order arrives.`}
      ctaTitle="Questions about your order?"
      ctaText="Our support team is happy to help with shipping timelines, freight quotes, and delivery scheduling."
      ctaLabel="Contact Support"
    >
      <InfoBlock title="Shipping Coverage">
        <p>THH Living currently ships within the 48 contiguous United States.</p>
        <p>At this time we do not ship to:</p>
        <InfoList
          items={[
            "Alaska",
            "Hawaii",
            "Puerto Rico",
            "Guam",
            "U.S. Virgin Islands",
            "International destinations",
          ]}
        />
      </InfoBlock>

      <InfoBlock title="Order Processing">
        <p>
          Orders are generally processed within 1 to 3 business days. Orders placed
          on weekends or holidays will be processed on the next business day.
        </p>
        <p>
          Custom, special-order, backordered, or pre-order items may require
          additional processing time. Customers will receive shipment
          confirmation and tracking information once the order has been
          dispatched.
        </p>
      </InfoBlock>

      <InfoBlock title="Delivery Estimates">
        <p>Estimated delivery times:</p>
        <InfoList
          items={[
            "Standard Orders: 3 to 7 business days",
            "Oversized Products: 7 to 14 business days",
            "Freight Deliveries: 7 to 21 business days",
            "Custom Orders: estimated on the product page",
          ]}
        />
        <p>Delivery dates are estimates only and are not guaranteed.</p>
      </InfoBlock>

      <InfoBlock title="Shipping Cost">
        <p>{shippingMessage}, within the continental United States.</p>
        <p>
          Certain oversized items, freight shipments, remote delivery locations,
          commercial projects, or special handling requests may incur additional
          charges. Any applicable charges will be disclosed before checkout.
        </p>
      </InfoBlock>

      <InfoBlock title="Delivery Inspection">
        <p>
          Customers are responsible for inspecting all shipments immediately upon
          delivery. If the package appears damaged:
        </p>
        <InfoList
          items={[
            "Take photographs of the packaging and product.",
            "Retain all original packaging materials.",
            "Contact THH Living within 48 hours of delivery.",
          ]}
        />
        <p>
          Failure to report shipping damage within 48 hours may affect our
          ability to process carrier claims.
        </p>
      </InfoBlock>

      <InfoBlock title="Lost or Stolen Packages">
        <p>
          Once a shipment is marked as delivered by the carrier, responsibility
          transfers to the recipient. THH Living will assist customers with
          carrier investigations when possible but cannot guarantee reimbursement
          for packages confirmed as delivered.
        </p>
      </InfoBlock>

      <InfoBlock title="Shipping Delays & Force Majeure">
        <p>THH Living shall not be responsible for delays caused by:</p>
        <InfoList
          items={[
            "Weather events",
            "Hurricanes",
            "Natural disasters",
            "Port congestion",
            "Customs delays",
            "Labor strikes",
            "Carrier disruptions",
            "Government actions",
            "Supply chain interruptions",
            "Events beyond our reasonable control",
          ]}
        />
      </InfoBlock>
    </SupportPage>
  );
}

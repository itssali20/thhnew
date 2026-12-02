import { sendMail, emailTransportConfigured } from "./mailer";

const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? "admin@thhliving.com";
const STORE_URL = process.env.AUTH_URL ?? "http://localhost:3000";

const SENDER = {
  noReply: { name: "THH LIVING", email: "noreply@thhliving.com" },
  info: { name: "THH LIVING INFO", email: "info@thhliving.com" },
  orders: { name: "THH LIVING ORDERS", email: "orders@thhliving.com" },
  returns: { name: "THH LIVING RETURNS", email: "returns@thhliving.com" },
  support: { name: "THH LIVING SUPPORT", email: "support@thhliving.com" },
  wholesale: { name: "THH LIVING WHOLESALE", email: "wholesale@thhliving.com" },
} as const;

/**
 * Brand tokens mirrored from the site's own palette (src/app/globals.css) so
 * every email reads as the same brand as the storefront.
 */
const BRAND = {
  night: "#1e1b16",
  ink: "#1c1813",
  inkMuted: "#6f6555",
  inkDim: "#9a8f7d",
  ivory: "#f5f1e8",
  ivorySoft: "#efe9dc",
  ivoryLine: "#e3dbc7",
  white: "#ffffff",
  gold: "#8A6535",
  goldSoft: "#B8935A",
  cream: "#d8c4a3",
  success: "#3f7a56",
  danger: "#a13a3a",
} as const;

const FONT_SERIF = "Georgia, 'Times New Roman', Times, serif";
const FONT_SANS = "'Segoe UI', Helvetica, Arial, sans-serif";

/** The real THH Living logo (public/tthlogo.jpeg), used in every email header. */
const LOGO_URL = abs("/tthlogo.jpeg");

export interface OrderEmailData {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  items: { name: string; finish: string | null; quantity: number; unitPrice: number; image?: string | null }[];
  subtotal: number;
  shipping: number;
  tax: number;
  discount?: number;
  couponCode?: string | null;
  storeCredit?: number;
  total: number;
  address: {
    fullName: string;
    line1: string;
    line2?: string | null;
    city: string;
    postalCode: string;
    country: string;
  };
}

function formatPrice(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
}

/** Escape user-supplied text before interpolating into HTML. */
function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function abs(url: string | null | undefined): string {
  if (!url) return STORE_URL;
  return url.startsWith("http") ? url : `${STORE_URL}${url}`;
}

/** Standard gold CTA button, or an outlined variant for a secondary action. */
function button(url: string, label: string, variant: "solid" | "outline" = "solid"): string {
  if (variant === "outline") {
    return `<a href="${url}" style="display:inline-block;background:${BRAND.white};color:${BRAND.ink};border:1.5px solid ${BRAND.ink};text-decoration:none;padding:12.5px 32px;border-radius:6px;font-family:${FONT_SANS};font-size:12px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;">${label}</a>`;
  }
  return `<a href="${url}" style="display:inline-block;background:${BRAND.goldSoft};color:${BRAND.night};text-decoration:none;padding:14px 34px;border-radius:6px;font-family:${FONT_SANS};font-size:12px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;">${label}</a>`;
}

/** Small callout card for a reference number (order #, return ID, tracking #). */
function refBadge(label: string, value: string, sub?: string): string {
  return `
    <div style="background:${BRAND.ivorySoft};border:1px solid ${BRAND.ivoryLine};border-radius:8px;padding:16px 20px;margin-bottom:28px;display:inline-block;">
      <p style="margin:0;font-family:${FONT_SANS};font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:${BRAND.gold};font-weight:700;">${label}</p>
      <p style="margin:4px 0 0;font-family:${FONT_SANS};font-size:20px;font-weight:700;color:${BRAND.ink};letter-spacing:0.04em;">${value}</p>
      ${sub ? `<p style="margin:6px 0 0;font-family:${FONT_SANS};font-size:12px;color:${BRAND.inkMuted};">${sub}</p>` : ""}
    </div>`;
}

function sectionLabel(text: string): string {
  return `<h2 style="margin:0 0 12px;font-family:${FONT_SANS};font-size:12px;letter-spacing:0.18em;text-transform:uppercase;color:${BRAND.inkDim};font-weight:700;">${text}</h2>`;
}

function heading(text: string): string {
  return `<h1 style="margin:0 0 10px;font-family:${FONT_SERIF};font-size:28px;font-weight:400;color:${BRAND.ink};letter-spacing:-0.3px;">${text}</h1>`;
}

function paragraph(html: string, opts: { muted?: boolean } = {}): string {
  return `<p style="margin:0 0 24px;font-family:${FONT_SANS};font-size:15px;color:${opts.muted ? BRAND.inkMuted : BRAND.ink};line-height:1.7;">${html}</p>`;
}

/** Product line-item table with thumbnail, name/finish, quantity, and price. */
function itemsTable(items: OrderEmailData["items"]): string {
  return items
    .map((item) => {
      const thumb = item.image
        ? `<img src="${abs(item.image)}" width="56" height="56" alt="${esc(item.name)}" style="display:block;width:56px;height:56px;border-radius:8px;object-fit:cover;background:${BRAND.ivorySoft};" />`
        : `<div style="width:56px;height:56px;border-radius:8px;background:${BRAND.ivorySoft};"></div>`;
      return `
      <tr>
        <td style="padding:14px 0;border-bottom:1px solid ${BRAND.ivoryLine};width:56px;">${thumb}</td>
        <td style="padding:14px 0 14px 16px;border-bottom:1px solid ${BRAND.ivoryLine};font-family:${FONT_SANS};font-size:14px;color:${BRAND.ink};vertical-align:middle;">
          <span style="font-weight:600;">${esc(item.name)}</span>${item.finish ? `<br/><span style="font-size:12px;color:${BRAND.inkDim};">${esc(item.finish)}</span>` : ""}
        </td>
        <td style="padding:14px 0;border-bottom:1px solid ${BRAND.ivoryLine};font-family:${FONT_SANS};font-size:13px;color:${BRAND.inkMuted};text-align:center;vertical-align:middle;">×${item.quantity}</td>
        <td style="padding:14px 0;border-bottom:1px solid ${BRAND.ivoryLine};font-family:${FONT_SANS};font-size:14px;color:${BRAND.ink};text-align:right;font-weight:700;vertical-align:middle;">${formatPrice(item.unitPrice * item.quantity)}</td>
      </tr>`;
    })
    .join("");
}

/** A single item's identity for a tracking-stage email, image + name only, no price/qty. */
export interface OrderItemSummary {
  name: string;
  image: string | null;
  finish?: string | null;
}

/**
 * Compact item list with a thumbnail per row, used on every order-lifecycle
 * email (preparing, shipped, delivered) so the customer always sees exactly
 * what's in the order, not just an order number.
 */
function itemsPreview(items: OrderItemSummary[]): string {
  if (items.length === 0) return "";
  return `
    ${sectionLabel("Your Items")}
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
      ${items
        .map((item) => {
          const thumb = item.image
            ? `<img src="${abs(item.image)}" width="56" height="56" alt="${esc(item.name)}" style="display:block;width:56px;height:56px;border-radius:8px;object-fit:cover;background:${BRAND.ivorySoft};" />`
            : `<div style="width:56px;height:56px;border-radius:8px;background:${BRAND.ivorySoft};"></div>`;
          return `
        <tr>
          <td style="padding:12px 0;border-bottom:1px solid ${BRAND.ivoryLine};width:56px;">${thumb}</td>
          <td style="padding:12px 0 12px 16px;border-bottom:1px solid ${BRAND.ivoryLine};font-family:${FONT_SANS};font-size:14px;color:${BRAND.ink};vertical-align:middle;">
            <span style="font-weight:600;">${esc(item.name)}</span>${item.finish ? `<br/><span style="font-size:12px;color:${BRAND.inkDim};">${esc(item.finish)}</span>` : ""}
          </td>
        </tr>`;
        })
        .join("")}
    </table>`;
}

/**
 * Shared wrapper for every outgoing email, dark header with the THH Living
 * wordmark (reproduced as styled text, not an image, see BRAND comment
 * above), a gold accent rule, the message body, and a matching ivory footer.
 */
function baseTemplate(title: string, previewText: string, bodyContent: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background:${BRAND.ivorySoft};font-family:${FONT_SANS};">
  <span style="display:none;max-height:0;overflow:hidden;">${previewText}</span>

  <table width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.ivorySoft};padding:40px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:${BRAND.white};border-radius:14px;overflow:hidden;box-shadow:0 4px 28px rgba(28,24,19,0.1);">

        <!-- Header, THH Living logo -->
        <tr>
          <td style="background:${BRAND.night};padding:36px 40px;text-align:center;">
            <img
              src="${LOGO_URL}"
              width="220"
              height="151"
              alt="THH LIVING, Outdoor Living. Refined."
              style="display:block;margin:0 auto;width:220px;height:151px;max-width:100%;border:0;font-family:${FONT_SERIF};font-size:16px;letter-spacing:0.2em;color:${BRAND.cream};"
            />
          </td>
        </tr>

        <!-- Gold accent rule -->
        <tr><td style="height:3px;line-height:3px;font-size:0;background:linear-gradient(90deg,${BRAND.gold},${BRAND.goldSoft},${BRAND.gold});">&nbsp;</td></tr>

        <!-- Body -->
        <tr><td style="padding:44px 40px;">
          ${bodyContent}
        </td></tr>

        <!-- Footer -->
        <tr>
          <td style="background:${BRAND.ivorySoft};border-top:1px solid ${BRAND.ivoryLine};padding:28px 40px;text-align:center;">
            <p style="margin:0 0 6px;font-family:${FONT_SERIF};font-size:13px;letter-spacing:0.16em;color:${BRAND.ink};">THH LIVING</p>
            <p style="margin:0;font-family:${FONT_SANS};font-size:12px;color:${BRAND.inkDim};line-height:1.8;">
              Premium Outdoor Lighting &amp; Living Collections · Miami, Florida<br/>
              <a href="${STORE_URL}" style="color:${BRAND.gold};text-decoration:none;font-weight:600;">Visit Store</a>
              &nbsp;·&nbsp;
              <a href="mailto:support@thhliving.com" style="color:${BRAND.gold};text-decoration:none;font-weight:600;">Contact Support</a>
            </p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

/* ── Orders ──────────────────────────────────────────────────────── */

export function buildCustomerEmail(data: OrderEmailData): string {
  const body = `
    ${heading("Order Confirmed")}
    ${paragraph(`Thank you, ${esc(data.customerName)}. We've received your order and will begin processing it shortly.`, { muted: true })}

    ${refBadge("Order Number", data.orderNumber)}

    ${sectionLabel("Your Items")}
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
      ${itemsTable(data.items)}
    </table>

    <!-- Totals -->
    <table width="100%" cellpadding="0" cellspacing="0" style="border-top:2px solid ${BRAND.ink};margin-bottom:32px;font-family:${FONT_SANS};">
      <tr>
        <td style="padding:10px 0 4px;font-size:13px;color:${BRAND.inkMuted};">Subtotal</td>
        <td style="padding:10px 0 4px;font-size:13px;color:${BRAND.inkMuted};text-align:right;">${formatPrice(data.subtotal)}</td>
      </tr>
      ${
        data.discount && data.discount > 0
          ? `<tr>
        <td style="padding:4px 0;font-size:13px;color:${BRAND.success};">Discount${data.couponCode ? ` (${esc(data.couponCode)})` : ""}</td>
        <td style="padding:4px 0;font-size:13px;color:${BRAND.success};text-align:right;">−${formatPrice(data.discount)}</td>
      </tr>`
          : ""
      }
      <tr>
        <td style="padding:4px 0;font-size:13px;color:${BRAND.inkMuted};">Shipping</td>
        <td style="padding:4px 0;font-size:13px;color:${BRAND.inkMuted};text-align:right;">${data.shipping === 0 ? "Free" : formatPrice(data.shipping)}</td>
      </tr>
      <tr>
        <td style="padding:4px 0;font-size:13px;color:${BRAND.inkMuted};">Tax</td>
        <td style="padding:4px 0;font-size:13px;color:${BRAND.inkMuted};text-align:right;">${formatPrice(data.tax)}</td>
      </tr>
      ${
        data.storeCredit && data.storeCredit > 0
          ? `<tr>
        <td style="padding:4px 0;font-size:13px;color:${BRAND.success};">Store Credit</td>
        <td style="padding:4px 0;font-size:13px;color:${BRAND.success};text-align:right;">−${formatPrice(data.storeCredit)}</td>
      </tr>`
          : ""
      }
      <tr>
        <td style="padding:12px 0 0;font-size:16px;font-weight:700;color:${BRAND.ink};border-top:1px solid ${BRAND.ivoryLine};">${data.storeCredit && data.storeCredit > 0 ? "Total Paid" : "Total"}</td>
        <td style="padding:12px 0 0;font-size:16px;font-weight:700;color:${BRAND.ink};text-align:right;border-top:1px solid ${BRAND.ivoryLine};">${formatPrice(data.total - (data.storeCredit ?? 0))}</td>
      </tr>
    </table>

    <!-- Shipping address -->
    ${sectionLabel("Shipping To")}
    <div style="background:${BRAND.ivorySoft};border-radius:8px;padding:16px 20px;margin-bottom:32px;">
      <p style="margin:0;font-family:${FONT_SANS};font-size:14px;color:${BRAND.ink};line-height:1.8;">
        ${esc(data.address.fullName)}<br/>
        ${esc(data.address.line1)}${data.address.line2 ? `, ${esc(data.address.line2)}` : ""}<br/>
        ${esc(data.address.city)}, ${esc(data.address.postalCode)}<br/>
        ${esc(data.address.country)}
      </p>
    </div>

    <div style="text-align:center;">
      ${button(`${STORE_URL}/order/${data.orderNumber}`, "Track Your Order →")}
    </div>
  `;

  return baseTemplate(
    `Order Confirmed, ${data.orderNumber}`,
    `Your THH Living order ${data.orderNumber} is confirmed. Total: ${formatPrice(data.total)}`,
    body
  );
}

export function buildAdminEmail(data: OrderEmailData): string {
  const body = `
    ${heading("New Order Received")}
    ${paragraph("A new order has been placed on THH Living.", { muted: true })}

    <!-- Order + Revenue side by side -->
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:32px;">
      <tr>
        <td style="width:50%;vertical-align:top;padding-right:12px;">
          <div style="background:${BRAND.ivorySoft};border-radius:8px;padding:16px 20px;">
            <p style="margin:0 0 4px;font-family:${FONT_SANS};font-size:10px;letter-spacing:0.2em;text-transform:uppercase;color:${BRAND.gold};font-weight:700;">Order</p>
            <p style="margin:0;font-family:${FONT_SANS};font-size:18px;font-weight:700;color:${BRAND.ink};">${data.orderNumber}</p>
          </div>
        </td>
        <td style="width:50%;vertical-align:top;padding-left:12px;">
          <div style="background:${BRAND.ivorySoft};border-radius:8px;padding:16px 20px;">
            <p style="margin:0 0 4px;font-family:${FONT_SANS};font-size:10px;letter-spacing:0.2em;text-transform:uppercase;color:${BRAND.gold};font-weight:700;">Revenue</p>
            <p style="margin:0;font-family:${FONT_SANS};font-size:18px;font-weight:700;color:${BRAND.success};">${formatPrice(data.total)}</p>
          </div>
        </td>
      </tr>
    </table>

    ${sectionLabel("Customer")}
    <div style="background:${BRAND.ivorySoft};border-radius:8px;padding:16px 20px;margin-bottom:28px;">
      <p style="margin:0;font-family:${FONT_SANS};font-size:14px;color:${BRAND.ink};line-height:1.8;">
        <strong>${esc(data.customerName)}</strong><br/>
        ${esc(data.customerEmail)}<br/>
        ${esc(data.address.line1)}${data.address.line2 ? `, ${esc(data.address.line2)}` : ""}, ${esc(data.address.city)}, ${esc(data.address.postalCode)}, ${esc(data.address.country)}
      </p>
    </div>

    ${sectionLabel("Items Ordered")}
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
      ${itemsTable(data.items)}
    </table>

    <table width="100%" cellpadding="0" cellspacing="0" style="border-top:2px solid ${BRAND.ink};margin-bottom:32px;font-family:${FONT_SANS};">
      <tr>
        <td style="padding:10px 0 4px;font-size:13px;color:${BRAND.inkMuted};">Subtotal</td>
        <td style="padding:10px 0 4px;font-size:13px;color:${BRAND.inkMuted};text-align:right;">${formatPrice(data.subtotal)}</td>
      </tr>
      <tr>
        <td style="padding:4px 0;font-size:13px;color:${BRAND.inkMuted};">Tax</td>
        <td style="padding:4px 0;font-size:13px;color:${BRAND.inkMuted};text-align:right;">${formatPrice(data.tax)}</td>
      </tr>
      <tr>
        <td style="padding:12px 0 0;font-size:16px;font-weight:700;color:${BRAND.ink};border-top:1px solid ${BRAND.ivoryLine};">Total</td>
        <td style="padding:12px 0 0;font-size:16px;font-weight:700;color:${BRAND.success};text-align:right;border-top:1px solid ${BRAND.ivoryLine};">${formatPrice(data.total)}</td>
      </tr>
    </table>

    <div style="text-align:center;">
      ${button(`${STORE_URL}/admin/orders`, "View in Admin →")}
    </div>
  `;

  return baseTemplate(
    `New Order, ${data.orderNumber}`,
    `New order ${data.orderNumber} from ${data.customerName} · ${formatPrice(data.total)}`,
    body
  );
}

export async function sendOrderEmails(data: OrderEmailData) {
  if (!emailTransportConfigured()) {
    console.warn("[email] No email transport configured, skipping order emails.");
    return;
  }

  const [customerResult, adminResult] = await Promise.allSettled([
    sendMail({
      to: data.customerEmail,
      subject: `Your THH Living Order is Confirmed, ${data.orderNumber}`,
      html: buildCustomerEmail(data),
      from: SENDER.orders,
    }),
    sendMail({
      to: ADMIN_EMAIL,
      subject: `New Order ${data.orderNumber}, ${new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(data.total)}`,
      html: buildAdminEmail(data),
      from: SENDER.orders,
    }),
  ]);

  if (customerResult.status === "rejected") {
    console.error("[email] Customer email failed:", customerResult.reason);
  }
  if (adminResult.status === "rejected") {
    console.error("[email] Admin email failed:", adminResult.reason);
  }
}

/* ── Abandoned cart (see api/cron/abandoned-cart) ─────────────────── */

export interface AbandonedCartEmailData {
  to: string;
  name: string;
  items: { name: string; finish: string | null; quantity: number; unitPrice: number; image?: string | null }[];
  subtotal: number;
}

export function buildAbandonedCartEmail(data: AbandonedCartEmailData): string {
  const body = `
    ${heading(`Still thinking it over, ${esc(data.name)}?`)}
    ${paragraph("Your selections are saved and waiting, exactly as you left them. Complete your order before they're gone.", { muted: true })}
    ${sectionLabel("In Your Bag")}
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:20px;">
      ${itemsTable(data.items)}
    </table>
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:32px;">
      <tr>
        <td style="padding-top:14px;font-family:${FONT_SANS};font-size:14px;color:${BRAND.inkMuted};">Subtotal</td>
        <td style="padding-top:14px;font-family:${FONT_SANS};font-size:16px;color:${BRAND.ink};font-weight:700;text-align:right;">${formatPrice(data.subtotal)}</td>
      </tr>
    </table>
    <div style="text-align:center;">
      ${button(`${STORE_URL}/cart`, "Return to Your Cart →")}
    </div>
  `;
  return baseTemplate("Your THH Living cart is waiting", "You left something behind, complete your order", body);
}

export async function sendAbandonedCartEmail(data: AbandonedCartEmailData) {
  if (!emailTransportConfigured()) {
    console.warn("[email] no transport, skipping abandoned cart email", data.to);
    return;
  }
  try {
    await sendMail({
      to: data.to,
      subject: "You left something in your cart",
      html: buildAbandonedCartEmail(data),
      from: SENDER.info,
    });
  } catch (err) {
    console.error("[email] abandoned cart email failed:", err);
  }
}

/* ── Auth, OTP verification ────────────────────────────────────── */

/** Send a 6-digit OTP to verify the user's email during registration. */
export async function sendVerificationCodeEmail(email: string, code: string) {
  if (!emailTransportConfigured()) {
    console.warn("[email] No email transport configured, OTP code:", code);
    throw new Error("No email transport configured.");
  }

  const body = `
    ${heading("Verify your email")}
    ${paragraph(`Enter the code below to complete your THH Living account registration. It expires in <strong style="color:${BRAND.ink};">10 minutes</strong>.`, { muted: true })}

    <div style="text-align:center;background:${BRAND.ivorySoft};border-radius:12px;padding:32px;margin-bottom:32px;">
      <p style="margin:0 0 8px;font-family:${FONT_SANS};font-size:11px;letter-spacing:0.22em;text-transform:uppercase;color:${BRAND.gold};font-weight:700;">
        Your verification code
      </p>
      <p style="margin:0;font-family:${FONT_SERIF};font-size:48px;font-weight:400;letter-spacing:0.25em;color:${BRAND.ink};">
        ${code}
      </p>
    </div>

    <p style="margin:0;font-family:${FONT_SANS};font-size:13px;color:${BRAND.inkDim};line-height:1.6;text-align:center;">
      If you didn't request this, you can safely ignore this email.
    </p>
  `;

  await sendMail({
    to: email,
    subject: `${code}, Your THH Living verification code`,
    html: baseTemplate("Verify your email, THH Living", `Your verification code is ${code}`, body),
    from: SENDER.noReply,
  });
}

/* ── Warranty ────────────────────────────────────────────────────── */

export interface WarrantyEmailData {
  firstName:    string;
  lastName:     string;
  email:        string;
  orderNumber:  string;
  productName:  string;
  purchaseDate: string;
}

export function buildWarrantyEmail(data: WarrantyEmailData): string {
  const body = `
    ${heading("Warranty Registered")}
    ${paragraph(`Hi ${esc(data.firstName)}, your product warranty has been successfully registered. Keep this email for your records.`, { muted: true })}

    <div style="background:${BRAND.ivorySoft};border-radius:10px;padding:24px 28px;margin-bottom:32px;">
      <table width="100%" cellpadding="0" cellspacing="0">
        ${[
          ["Product",       esc(data.productName)],
          ["Order Number",  esc(data.orderNumber)],
          ["Purchase Date", esc(data.purchaseDate)],
          ["Registered To", `${esc(data.firstName)} ${esc(data.lastName)}`],
          ["Email",         esc(data.email)],
        ]
          .map(
            ([label, value]) => `
          <tr>
            <td style="padding:7px 0;font-family:${FONT_SANS};font-size:11px;letter-spacing:0.15em;text-transform:uppercase;color:${BRAND.inkDim};font-weight:700;width:40%;">${label}</td>
            <td style="padding:7px 0;font-family:${FONT_SANS};font-size:14px;color:${BRAND.ink};font-weight:500;">${value}</td>
          </tr>`
          )
          .join("")}
      </table>
    </div>

    ${paragraph("If you ever need to make a warranty claim, simply reply to this email or contact our support team with your order number.", { muted: true })}

    <div style="text-align:center;">
      ${button(STORE_URL, "Visit THH Living →")}
    </div>
  `;

  return baseTemplate(
    "Warranty Registered, THH Living",
    `Your ${data.productName} warranty is now active. Order ${data.orderNumber}.`,
    body
  );
}

export async function sendWarrantyConfirmationEmail(data: WarrantyEmailData) {
  if (!emailTransportConfigured()) {
    console.warn("[email] No email transport configured, skipping warranty email.");
    return;
  }

  await sendMail({
    to:      data.email,
    subject: `Your THH Living Warranty is Registered, ${data.productName}`,
    html:    buildWarrantyEmail(data),
    from:    SENDER.support,
  }).catch((err: unknown) => {
    console.error("[email] Warranty email failed:", err);
  });
}

/* ── Returns & exchanges ─────────────────────────────────────── */

export type ReturnEmailKind = "REQUESTED" | "APPROVED" | "RECEIVED" | "COMPLETED" | "REJECTED";

export interface ReturnEmailData {
  to: string;
  customerName: string;
  returnNumber: string;
  orderNumber: string;
  kind: ReturnEmailKind;
  resolutionLabel: string;
  items: { name: string; quantity: number }[];
  trackingNumber?: string | null;
  labelUrl?: string | null;
  returnUrl: string;
  note?: string | null;
  refundAmount?: number | null;
}

const RETURN_COPY: Record<ReturnEmailKind, { subject: (n: string) => string; heading: string; intro: (name: string) => string }> = {
  REQUESTED: {
    subject: (n) => `Return started, ${n}`,
    heading: "Return request received",
    intro: (name) => `Thanks, ${name}. We've logged your return request and will review it shortly. You'll get another email with your prepaid UPS label once it's approved.`,
  },
  APPROVED: {
    subject: (n) => `Your return label is ready, ${n}`,
    heading: "Return approved, ship it back",
    intro: (name) => `Good news, ${name}. Your return is approved. Print the prepaid UPS label below, attach it to the package, and drop it at any UPS location.`,
  },
  RECEIVED: {
    subject: (n) => `We've received your return, ${n}`,
    heading: "Return received",
    intro: (name) => `We've received your package, ${name}, and our team is inspecting it now. Your refund or replacement will be processed shortly.`,
  },
  COMPLETED: {
    subject: (n) => `Your return is complete, ${n}`,
    heading: "Return complete",
    intro: (name) => `All done, ${name}. Your return has been processed.`,
  },
  REJECTED: {
    subject: (n) => `Update on your return, ${n}`,
    heading: "Return could not be approved",
    intro: (name) => `Hi ${name}, unfortunately we weren't able to approve this return request.`,
  },
};

function buildReturnEmail(data: ReturnEmailData): string {
  const copy = RETURN_COPY[data.kind];
  const itemsHtml = data.items
    .map(
      (it) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid ${BRAND.ivoryLine};font-family:${FONT_SANS};font-size:14px;color:${BRAND.ink};">${esc(it.name)}</td><td style="padding:8px 0;border-bottom:1px solid ${BRAND.ivoryLine};font-family:${FONT_SANS};font-size:14px;color:${BRAND.inkMuted};text-align:right;">×${it.quantity}</td></tr>`
    )
    .join("");

  const labelBlock =
    data.kind === "APPROVED" && data.labelUrl
      ? `<div style="text-align:center;margin:8px 0 28px;">
           ${button(abs(data.labelUrl), "Download UPS Return Label →")}
           ${data.trackingNumber ? `<p style="margin:14px 0 0;font-family:${FONT_SANS};font-size:13px;color:${BRAND.inkMuted};">Tracking: <strong style="color:${BRAND.ink};">${esc(data.trackingNumber)}</strong></p>` : ""}
         </div>`
      : "";

  const refundBlock =
    data.kind === "COMPLETED" && data.refundAmount != null
      ? `<p style="margin:0 0 24px;font-family:${FONT_SANS};font-size:15px;color:${BRAND.ink};">Resolution: <strong>${esc(data.resolutionLabel)}</strong> ${formatPrice(data.refundAmount)}.</p>`
      : `<p style="margin:0 0 24px;font-family:${FONT_SANS};font-size:14px;color:${BRAND.inkMuted};">Resolution: <strong style="color:${BRAND.ink};">${esc(data.resolutionLabel)}</strong></p>`;

  const noteBlock = data.note
    ? `<div style="background:${BRAND.ivorySoft};border-radius:8px;padding:16px 20px;margin-bottom:24px;"><p style="margin:0;font-family:${FONT_SANS};font-size:13px;color:${BRAND.inkMuted};line-height:1.6;">${esc(data.note)}</p></div>`
    : "";

  const body = `
    ${heading(copy.heading)}
    ${paragraph(esc(copy.intro(data.customerName)), { muted: true })}

    ${refBadge("Return ID", data.returnNumber, `Order ${data.orderNumber}`)}

    ${labelBlock}
    ${refundBlock}
    ${noteBlock}

    ${sectionLabel("Items")}
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;">${itemsHtml}</table>

    <div style="text-align:center;">
      ${button(abs(data.returnUrl), "View Return Status →", "outline")}
    </div>
  `;

  return baseTemplate(copy.subject(data.returnNumber), copy.intro(data.customerName), body);
}

/** Send a return lifecycle email. Silently no-ops if no transport is configured. */
export async function sendReturnStatusEmail(data: ReturnEmailData) {
  if (!emailTransportConfigured()) {
    console.warn("[email] no transport, skipping return email", data.returnNumber);
    return;
  }
  const copy = RETURN_COPY[data.kind];
  try {
    await sendMail({
      to: data.to,
      subject: copy.subject(data.returnNumber),
      html: buildReturnEmail(data),
      from: SENDER.returns,
    });
  } catch (err) {
    console.error("[email] return email failed:", err);
  }
}

/* ── Shipment tracking (outbound) ───────────────────────────────── */

export interface ShipmentEmailData {
  to: string;
  customerName: string;
  orderNumber: string;
  carrier: string;
  trackingNumber: string;
  trackingUrl: string;
  orderUrl: string;
  items: OrderItemSummary[];
}

/** Order moved from Confirmed to Preparing, sent the moment it's pushed to the warehouse. */
export async function sendOrderPreparingEmail(data: {
  to: string;
  customerName: string;
  orderNumber: string;
  orderUrl: string;
  items: OrderItemSummary[];
}) {
  if (!emailTransportConfigured()) {
    console.warn("[email] no transport, skipping preparing email", data.orderNumber);
    return;
  }
  const body = `
    ${heading("Your order is being prepared")}
    ${paragraph(`Good news, ${esc(data.customerName)}, order ${data.orderNumber} has been confirmed and is now being prepared at our warehouse.`, { muted: true })}
    ${itemsPreview(data.items)}
    <div style="text-align:center;margin-bottom:8px;">
      ${button(data.orderUrl, "View Order →")}
    </div>
  `;
  try {
    await sendMail({
      to: data.to,
      subject: `Your order is being prepared, ${data.orderNumber}`,
      html: baseTemplate("Order being prepared", `${data.orderNumber} is being prepared`, body),
      from: SENDER.orders,
    });
  } catch (err) {
    console.error("[email] preparing email failed:", err);
  }
}

/** Order has shipped, sent the moment the outbound UPS shipment is created. */
export async function sendOrderShippedEmail(data: ShipmentEmailData) {
  if (!emailTransportConfigured()) {
    console.warn("[email] no transport, skipping shipped email", data.orderNumber);
    return;
  }
  const body = `
    ${heading("Your order has shipped")}
    ${paragraph(`Good news, ${esc(data.customerName)}, order ${data.orderNumber} is on its way via ${esc(data.carrier)}.`, { muted: true })}
    ${itemsPreview(data.items)}
    ${refBadge("Tracking Number", data.trackingNumber)}

    <div style="text-align:center;margin-bottom:8px;">
      ${button(data.trackingUrl, "Track Shipment →")}
    </div>
  `;
  try {
    await sendMail({
      to: data.to,
      subject: `Your order has shipped, ${data.orderNumber}`,
      html: baseTemplate("Order shipped", `Track ${data.orderNumber}`, body),
      from: SENDER.orders,
    });
  } catch (err) {
    console.error("[email] shipped email failed:", err);
  }
}

export interface DeliveredEmailItem {
  name: string;
  image: string | null;
  productSlug: string | null;
}

/** Order was delivered, the carrier webhook fired automatically. */
export async function sendOrderDeliveredEmail(
  data: Omit<ShipmentEmailData, "items"> & {
    returnEligibleUntil: string;
    /** Formatted delivery date, e.g. "July 18, 2026", shown prominently like a carrier's own delivery notice. */
    deliveredDate: string;
    items: DeliveredEmailItem[];
  }
) {
  if (!emailTransportConfigured()) {
    console.warn("[email] no transport, skipping delivered email", data.orderNumber);
    return;
  }

  const reviewableItems = data.items.filter((it): it is DeliveredEmailItem & { productSlug: string } => !!it.productSlug);
  const reviewLinks =
    reviewableItems.length > 0
      ? `
    ${sectionLabel("Loved it? Tell others")}
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
      ${reviewableItems
        .map(
          (it) => `
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid ${BRAND.ivoryLine};font-family:${FONT_SANS};font-size:14px;color:${BRAND.ink};">${esc(it.name)}</td>
          <td style="padding:10px 0;border-bottom:1px solid ${BRAND.ivoryLine};text-align:right;">
            <a href="${abs(`/products/${it.productSlug}#reviews`)}" style="color:${BRAND.gold};text-decoration:none;font-family:${FONT_SANS};font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;">Write a Review →</a>
          </td>
        </tr>`
        )
        .join("")}
    </table>`
      : "";

  const body = `
    ${heading("Delivered!")}
    ${paragraph(`Order ${data.orderNumber} was delivered on <strong style="color:${BRAND.ink};">${esc(data.deliveredDate)}</strong>, ${esc(data.customerName)}. We hope you love it.`, { muted: true })}
    ${itemsPreview(data.items)}
    <p style="margin:0 0 28px;font-family:${FONT_SANS};font-size:14px;color:${BRAND.ink};">
      Changed your mind, or something not quite right? You can return or exchange it until
      <strong>${data.returnEligibleUntil}</strong>.
    </p>
    <div style="text-align:center;margin-bottom:28px;">
      <span style="display:inline-block;margin:0 6px 10px;">${button(data.orderUrl, "View Order →")}</span>
      <span style="display:inline-block;margin:0 6px 10px;">${button(abs(`/warranty?order=${encodeURIComponent(data.orderNumber)}`), "Register Warranty →", "outline")}</span>
    </div>
    ${reviewLinks}
  `;
  try {
    await sendMail({
      to: data.to,
      subject: `Delivered, ${data.orderNumber}`,
      html: baseTemplate("Order delivered", `${data.orderNumber} was delivered`, body),
      from: SENDER.orders,
    });
  } catch (err) {
    console.error("[email] delivered email failed:", err);
  }
}

/* ── THH Trade Program ──────────────────────────────────────────── */

/** Sent the moment a trade application is submitted (or resubmitted after rejection). */
export async function sendTradeApplicationReceivedEmail(data: { to: string; name: string; companyName: string }) {
  if (!emailTransportConfigured()) {
    console.warn("[email] no transport, skipping trade application email", data.to);
    return;
  }
  const body = `
    ${heading("Thanks for applying")}
    ${paragraph(`Hi ${esc(data.name)}, we've received your THH Trade application for <strong style="color:${BRAND.ink};">${esc(data.companyName)}</strong>. Our team reviews every application personally, you'll get a reply soon, usually within 1 to 2 business days.`, { muted: true })}
    <div style="background:${BRAND.ivorySoft};border-radius:8px;padding:16px 20px;">
      <p style="margin:0;font-family:${FONT_SANS};font-size:13px;color:${BRAND.inkMuted};line-height:1.6;">
        You can check your application status anytime from your account's Trade Dashboard.
      </p>
    </div>
    <div style="text-align:center;margin-top:28px;">
      ${button(`${STORE_URL}/account/trade`, "View Application →")}
    </div>
  `;
  try {
    await sendMail({
      to: data.to,
      subject: "Thanks for applying to THH Trade",
      html: baseTemplate("Trade application received", `We've received your THH Trade application for ${data.companyName}`, body),
      from: SENDER.wholesale,
    });
  } catch (err) {
    console.error("[email] trade application email failed:", err);
  }
}

/** Sent when an admin approves a trade application and assigns a membership tier. */
export async function sendTradeApprovedEmail(data: {
  to: string;
  name: string;
  companyName: string;
  tierLabel: string;
  discountPercent: number;
}) {
  if (!emailTransportConfigured()) {
    console.warn("[email] no transport, skipping trade approval email", data.to);
    return;
  }
  const body = `
    ${heading("You're approved!")}
    ${paragraph(`Great news, ${esc(data.name)}, your THH Trade application for <strong style="color:${BRAND.ink};">${esc(data.companyName)}</strong> has been approved. You've been enrolled as a:`, { muted: true })}
    <div style="background:${BRAND.ivorySoft};border:1px solid ${BRAND.ivoryLine};border-radius:8px;padding:20px 24px;margin-bottom:24px;text-align:center;">
      <p style="margin:0;font-family:${FONT_SANS};font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:${BRAND.gold};font-weight:700;">${esc(data.tierLabel)}</p>
      <p style="margin:6px 0 0;font-family:${FONT_SERIF};font-size:28px;font-weight:400;color:${BRAND.ink};">${data.discountPercent}% off every order</p>
    </div>
    ${paragraph("Your discount is applied automatically at checkout, no code needed. Manage your profile and view your benefits anytime from your Trade Dashboard.", { muted: true })}
    <div style="text-align:center;">
      ${button(`${STORE_URL}/account/trade`, "Go to Trade Dashboard →")}
    </div>
  `;
  try {
    await sendMail({
      to: data.to,
      subject: `Welcome to THH Trade, you're a ${data.tierLabel}`,
      html: baseTemplate("Trade application approved", `You're now a ${data.tierLabel} with ${data.discountPercent}% off`, body),
      from: SENDER.wholesale,
    });
  } catch (err) {
    console.error("[email] trade approval email failed:", err);
  }
}

/** Sent when an admin rejects a trade application. */
export async function sendTradeRejectedEmail(data: { to: string; name: string; companyName: string }) {
  if (!emailTransportConfigured()) {
    console.warn("[email] no transport, skipping trade rejection email", data.to);
    return;
  }
  const body = `
    ${heading("Update on your application")}
    ${paragraph(`Hi ${esc(data.name)}, thank you for your interest in THH Trade. After review, we weren't able to approve the application for <strong style="color:${BRAND.ink};">${esc(data.companyName)}</strong> at this time.`, { muted: true })}
    ${paragraph("If you'd like to provide more detail about your practice, you're welcome to update and resubmit your application from your account.", { muted: true })}
    <div style="text-align:center;">
      ${button(`${STORE_URL}/account/trade`, "Update Application →", "outline")}
    </div>
  `;
  try {
    await sendMail({
      to: data.to,
      subject: "Update on your THH Trade application",
      html: baseTemplate("Trade application update", `An update on your THH Trade application for ${data.companyName}`, body),
      from: SENDER.wholesale,
    });
  } catch (err) {
    console.error("[email] trade rejection email failed:", err);
  }
}

/** Sent by the daily birthday cron, a congratulatory note plus a store-credit gift. */
export async function sendBirthdayGiftEmail(data: {
  to: string;
  name: string;
  creditAmount: number;
}) {
  if (!emailTransportConfigured()) {
    console.warn("[email] no transport, skipping birthday gift email", data.to);
    return;
  }
  const body = `
    ${heading(`Happy Birthday, ${esc(data.name)}!`)}
    ${paragraph("From all of us at THH Living, we hope your day is as beautifully lit as the spaces we help create.", { muted: true })}
    <div style="background:${BRAND.ivorySoft};border:1px solid ${BRAND.ivoryLine};border-radius:8px;padding:20px 24px;margin-bottom:24px;text-align:center;">
      <p style="margin:0;font-family:${FONT_SANS};font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:${BRAND.gold};font-weight:700;">Our Gift To You</p>
      <p style="margin:6px 0 0;font-family:${FONT_SERIF};font-size:32px;font-weight:400;color:${BRAND.ink};">${formatPrice(data.creditAmount)} in store credit</p>
    </div>
    ${paragraph("It's already applied to your account and ready to use on your next order, no code needed.", { muted: true })}
    <div style="text-align:center;">
      ${button(`${STORE_URL}/products`, "Treat Yourself →")}
    </div>
  `;
  try {
    await sendMail({
      to: data.to,
      subject: `Happy Birthday, ${data.name}, a gift is waiting for you`,
      html: baseTemplate("Happy Birthday from THH Living", `${formatPrice(data.creditAmount)} in store credit is waiting for you`, body),
      from: SENDER.info,
    });
  } catch (err) {
    console.error("[email] birthday gift email failed:", err);
  }
}

/**
 * Sent whenever store credit is added to a customer's account, from any
 * source (admin manual grant, Trade credit, etc.) other than the birthday
 * gift flow, which sends its own dedicated `sendBirthdayGiftEmail` instead.
 */
export async function sendStoreCreditEmail(data: {
  to: string;
  amount: number;
  reason: string;
}) {
  if (!emailTransportConfigured()) {
    console.warn("[email] no transport, skipping store credit email", data.to);
    return;
  }
  const body = `
    ${heading("You've received store credit")}
    ${paragraph("Good news, THH Living has added credit to your account.", { muted: true })}
    <div style="background:${BRAND.ivorySoft};border:1px solid ${BRAND.ivoryLine};border-radius:8px;padding:20px 24px;margin-bottom:24px;text-align:center;">
      <p style="margin:0;font-family:${FONT_SANS};font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:${BRAND.gold};font-weight:700;">Store Credit Added</p>
      <p style="margin:6px 0 0;font-family:${FONT_SERIF};font-size:32px;font-weight:400;color:${BRAND.ink};">${formatPrice(data.amount)}</p>
      <p style="margin:8px 0 0;font-family:${FONT_SANS};font-size:13px;color:${BRAND.inkMuted};">${esc(data.reason)}</p>
    </div>
    ${paragraph("It's already applied to your account and ready to use on your next order, no code needed.", { muted: true })}
    <div style="text-align:center;">
      ${button(`${STORE_URL}/products`, "Shop Now →")}
    </div>
  `;
  try {
    await sendMail({
      to: data.to,
      subject: `${formatPrice(data.amount)} in store credit has been added to your account`,
      html: baseTemplate("Store credit added", `${formatPrice(data.amount)} in store credit is waiting for you`, body),
      from: SENDER.info,
    });
  } catch (err) {
    console.error("[email] store credit email failed:", err);
  }
}

/* ── Employee invitations (RBAC) ───────────────────────────────── */

export async function sendEmployeeInviteEmail(data: {
  to: string;
  employeeName: string;
  roleName: string;
  setupUrl: string;
  isReset?: boolean;
}) {
  const title = data.isReset ? "Reset your THH Living Admin password" : "You've been added to THH Living";
  const intro = data.isReset
    ? "Use the button below to set a new password for your admin account."
    : `An admin account has been created for you on THH Living, assigned the role of <strong style="color:${BRAND.ink};">${esc(data.roleName)}</strong>.`;

  const body = `
    ${heading(title)}
    <p style="margin:0 0 16px;font-family:${FONT_SANS};font-size:15px;color:${BRAND.ink};line-height:1.7;">Hi ${esc(data.employeeName)},</p>
    ${paragraph(intro, { muted: true })}
    <div style="text-align:center;margin-bottom:28px;">
      ${button(data.setupUrl, `${data.isReset ? "Reset Password" : "Set Your Password"} →`)}
    </div>
    <p style="margin:0;font-family:${FONT_SANS};font-size:12.5px;color:${BRAND.inkDim};line-height:1.6;">
      This link expires in 7 days. If you weren't expecting this email, you can safely ignore it.
    </p>
  `;
  try {
    await sendMail({
      to: data.to,
      subject: data.isReset ? "Reset your THH Living Admin password" : "Your THH Living Admin account is ready",
      html: baseTemplate(title, intro.replace(/<[^>]+>/g, ""), body),
      from: SENDER.info,
    });
  } catch (err) {
    console.error("[email] employee invite email failed:", err);
  }
}

/* ── Customer account setup (created automatically from a guest order) ── */

/**
 * Sent right after a guest checkout, once their new account exists, inviting
 * them to set a password. The order itself is already confirmed separately
 * via sendOrderEmails, this is purely "here's an account, claim it."
 */
export async function sendCustomerAccountSetupEmail(data: {
  to: string;
  customerName: string;
  orderNumber: string;
  setupUrl: string;
}) {
  if (!emailTransportConfigured()) {
    console.warn("[email] no transport, skipping account setup email", data.to);
    return;
  }
  const body = `
    ${heading("Set up your account")}
    ${paragraph(`Hi ${esc(data.customerName)}, thanks for your order! We've created an account for you using this email address so you can track order ${data.orderNumber}, view your order history, and check out faster next time.`, { muted: true })}
    <div style="text-align:center;margin-bottom:28px;">
      ${button(data.setupUrl, "Set Your Password →")}
    </div>
    <p style="margin:0;font-family:${FONT_SANS};font-size:12.5px;color:${BRAND.inkDim};line-height:1.6;">
      This link expires in 30 days. If you'd rather not create an account, no action is needed, your order is confirmed either way.
    </p>
  `;
  try {
    await sendMail({
      to: data.to,
      subject: "Set up your THH Living account",
      html: baseTemplate("Set up your account", `Set a password to access your THH Living account`, body),
      from: SENDER.orders,
    });
  } catch (err) {
    console.error("[email] account setup email failed:", err);
  }
}

/* ── Admin → customer broadcast ─────────────────────────────────── */

/** Turn a plain-text admin message into safe, on-brand paragraph HTML. */
function messageToHtml(message: string): string {
  return message
    .split(/\n{2,}/)
    .map((para) => para.trim())
    .filter(Boolean)
    .map(
      (para) =>
        `<p style="margin:0 0 18px;font-family:${FONT_SANS};font-size:15px;color:${BRAND.ink};line-height:1.75;">${esc(para).replace(/\n/g, "<br/>")}</p>`
    )
    .join("");
}

/** Dashed-border coupon code callout, e.g. embedded in an admin broadcast email. */
function couponBox(code: string, percentOff: number): string {
  return `
    <div style="background:${BRAND.ivorySoft};border:1.5px dashed ${BRAND.gold};border-radius:8px;padding:20px 24px;margin-bottom:24px;text-align:center;">
      <p style="margin:0;font-family:${FONT_SANS};font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:${BRAND.gold};font-weight:700;">${percentOff}% Off, Use Code</p>
      <p style="margin:6px 0 0;font-family:${FONT_SERIF};font-size:28px;font-weight:400;color:${BRAND.ink};letter-spacing:0.06em;">${esc(code)}</p>
    </div>`;
}

/**
 * Send a one-off message an admin composed in the panel to a single recipient,
 * wrapped in the standard THH template. Throws on failure so the caller can
 * tally per-recipient results. Sent from info@ (the general brand address).
 */
export async function sendBroadcastEmail(data: {
  to: string;
  subject: string;
  heading?: string;
  message: string;
  /** Optional image shown below the headline, full-width within the email body. */
  imageUrl?: string | null;
  /** Optional coupon callout, shown after the message. Percent-off is looked
   * up server-side from the live Coupon record, never trusted from the form. */
  coupon?: { code: string; percentOff: number } | null;
}) {
  const headingHtml = data.heading ? heading(esc(data.heading)) : "";
  const imageHtml = data.imageUrl
    ? `<img src="${abs(data.imageUrl)}" alt="" width="520" style="display:block;width:100%;max-width:520px;height:auto;border-radius:10px;margin:0 0 24px;" />`
    : "";
  const couponHtml = data.coupon ? couponBox(data.coupon.code, data.coupon.percentOff) : "";
  const body = `${headingHtml}${imageHtml}${messageToHtml(data.message)}${couponHtml}`;
  await sendMail({
    to: data.to,
    subject: data.subject,
    html: baseTemplate(data.subject, data.heading ?? data.subject, body),
    from: SENDER.info,
  });
}

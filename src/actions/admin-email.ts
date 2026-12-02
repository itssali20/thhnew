"use server";

import { requirePermission, RbacError } from "@/lib/rbac/permissions";
import { logAudit } from "@/lib/rbac/audit";
import { db } from "@/lib/db";
import { sendBroadcastEmail } from "@/lib/email";
import { emailTransportConfigured } from "@/lib/mailer";

export type SendEmailState =
  | { ok: true; sent: number; failed: number; total: number }
  | { ok: false; error: string }
  | undefined;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parseEmails(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(/[\s,;]+/)
        .map((e) => e.trim().toLowerCase())
        .filter((e) => EMAIL_RE.test(e))
    )
  );
}

/** Send an admin-composed message to customers (all, selected, or typed-in addresses). */
export async function sendCustomerEmail(
  _prev: SendEmailState,
  formData: FormData
): Promise<SendEmailState> {
  let ctx;
  try {
    ctx = await requirePermission("MARKETING", "CREATE");
  } catch (err) {
    return { ok: false, error: err instanceof RbacError ? err.message : "Unauthorized." };
  }

  if (!emailTransportConfigured()) {
    return { ok: false, error: "No email transport is configured yet, set up SMTP or Resend first." };
  }

  const subject = String(formData.get("subject") ?? "").trim();
  const heading = String(formData.get("heading") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  const mode = String(formData.get("mode") ?? "selected");
  const imageUrl = String(formData.get("imageUrl") ?? "").trim();
  const couponCodeRaw = String(formData.get("couponCode") ?? "").trim();

  if (!subject) return { ok: false, error: "Enter a subject line." };
  if (message.length < 10) return { ok: false, error: "Write a message (at least 10 characters)." };

  // Look the coupon up server-side rather than trust a percent-off value from
  // the form, an admin picks a code, the discount shown in the email is
  // always whatever that code actually grants right now.
  let coupon: { code: string; percentOff: number } | null = null;
  if (couponCodeRaw) {
    const found = await db.coupon.findUnique({ where: { code: couponCodeRaw } });
    if (!found || !found.active) return { ok: false, error: "That coupon is no longer active." };
    if (found.expiresAt && found.expiresAt < new Date()) {
      return { ok: false, error: "That coupon has expired." };
    }
    coupon = { code: found.code, percentOff: found.percentOff };
  }

  // Resolve the recipient list from the chosen mode.
  let recipients: string[] = [];
  if (mode === "all") {
    const users = await db.user.findMany({
      where: { role: "USER", blocked: false },
      select: { email: true },
    });
    recipients = users.map((u) => u.email.toLowerCase());
  } else if (mode === "selected") {
    const ids = formData.getAll("customerIds").map(String).filter(Boolean);
    if (ids.length === 0) return { ok: false, error: "Select at least one customer." };
    const users = await db.user.findMany({ where: { id: { in: ids } }, select: { email: true } });
    recipients = users.map((u) => u.email.toLowerCase());
  } else {
    recipients = parseEmails(String(formData.get("customEmails") ?? ""));
    if (recipients.length === 0) return { ok: false, error: "Enter at least one valid email address." };
  }

  recipients = Array.from(new Set(recipients.filter((e) => EMAIL_RE.test(e))));
  if (recipients.length === 0) return { ok: false, error: "No valid recipients found." };

  // Send in small batches so a large list doesn't hammer the SMTP connection.
  let sent = 0;
  let failed = 0;
  const BATCH = 5;
  for (let i = 0; i < recipients.length; i += BATCH) {
    const batch = recipients.slice(i, i + BATCH);
    const results = await Promise.allSettled(
      batch.map((to) =>
        sendBroadcastEmail({
          to,
          subject,
          heading: heading || undefined,
          message,
          imageUrl: imageUrl || undefined,
          coupon,
        })
      )
    );
    for (const r of results) r.status === "fulfilled" ? sent++ : failed++;
  }

  await logAudit(ctx, {
    action: "Customer email sent",
    module: "MARKETING",
    newValue: {
      subject,
      mode,
      recipients: recipients.length,
      sent,
      failed,
      hasImage: !!imageUrl,
      couponCode: coupon?.code ?? null,
    },
  });

  return { ok: true, sent, failed, total: recipients.length };
}

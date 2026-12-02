import nodemailer from "nodemailer";
import { Resend } from "resend";

const FROM = process.env.EMAIL_FROM ?? "THH Living <orders@thhliving.com>";

const SMTP_HOST = process.env.SMTP_HOST;
const SMTP_PORT = process.env.SMTP_PORT;
const SMTP_USER = process.env.SMTP_USER;
const SMTP_PASS = process.env.SMTP_PASS;

const smtpConfigured = !!(
  SMTP_USER &&
  SMTP_PASS &&
  !SMTP_PASS.startsWith("PASTE_")
);

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

let transporter: nodemailer.Transporter | null = null;
function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: SMTP_HOST ?? "smtp.gmail.com",
      port: SMTP_PORT ? Number(SMTP_PORT) : 465,
      secure: (SMTP_PORT ? Number(SMTP_PORT) : 465) === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    });
  }
  return transporter;
}

export interface MailMessage {
  to: string;
  subject: string;
  html: string;
  /** Override the sender identity for this message (name + address). */
  from?: { name: string; email: string };
}

/**
 * Send an email. Prefers SMTP (e.g. a Gmail App Password) when configured,
 * falling back to Resend. Throws if no transport is configured or every
 * configured transport fails.
 *
 * SMTP counts as "configured" only once SMTP_PASS is a real App Password,
 * a leftover "PASTE_..." placeholder is treated as unset so sends fall
 * through to Resend instead of failing Gmail auth on every attempt.
 *
 * Per-message `from` (see src/lib/email.ts's SENDER map) is honored on both
 * transports so each email type sends from its own address, orders@ for order
 * emails, returns@ for returns, support@ for warranty, wholesale@ for trade,
 * info@ for general, noreply@ for auth. On Gmail SMTP this requires the From
 * address to be a verified "Send mail as" alias on the authenticated account,
 * Gmail rejects (or rewrites) any From that isn't. When no `from` is given we
 * fall back to the authenticated SMTP_USER, which is always valid.
 */
export async function sendMail({ to, subject, html, from }: MailMessage) {
  if (smtpConfigured) {
    await getTransporter().sendMail({
      from: from ? `${from.name} <${from.email}>` : `THH Living <${SMTP_USER}>`,
      to,
      replyTo: from ? from.email : undefined,
      subject,
      html,
    });
    return;
  }

  if (resend) {
    const result = await resend.emails.send({
      from: from ? `${from.name} <${from.email}>` : FROM,
      to,
      subject,
      html,
    });
    if (result.error) {
      throw new Error(`Resend error: ${result.error.message}`);
    }
    return;
  }

  throw new Error(
    "No email transport configured. Set SMTP_USER/SMTP_PASS, or RESEND_API_KEY."
  );
}

export function emailTransportConfigured() {
  return smtpConfigured || !!resend;
}

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { awardStoreCredit } from "@/lib/loyalty";
import { sendBirthdayGiftEmail } from "@/lib/email";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

/** The gift-credit amount, a deliberate loss-leader intended to draw a larger follow-on order. */
const BIRTHDAY_CREDIT_AMOUNT = 50;

/**
 * Scheduled once-daily (see vercel.json). Finds every customer whose
 * dateOfBirth falls on today's month/day, grants a one-time gift store
 * credit, and sends a congratulatory email. `lastBirthdayCreditYear` makes
 * this idempotent, a customer can only be gifted once per calendar year even
 * if the cron fires more than once on their birthday.
 *
 * Auth: when CRON_SECRET is set, Vercel Cron sends `Authorization: Bearer <secret>`
 * automatically; we reject anything else.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const now = new Date();
  const month = now.getUTCMonth() + 1;
  const day = now.getUTCDate();
  const year = now.getUTCFullYear();

  // Postgres month/day extraction on dateOfBirth, filtered further in JS since
  // Prisma has no native EXTRACT filter; the candidate set (has a DOB, not
  // already gifted this year) is small enough to scan in memory.
  const candidates = await db.user.findMany({
    where: {
      dateOfBirth: { not: null },
      OR: [{ lastBirthdayCreditYear: null }, { lastBirthdayCreditYear: { lt: year } }],
    },
    select: { id: true, email: true, name: true, dateOfBirth: true },
  });

  const birthdays = candidates.filter((u) => {
    if (!u.dateOfBirth) return false;
    return u.dateOfBirth.getUTCMonth() + 1 === month && u.dateOfBirth.getUTCDate() === day;
  });

  let gifted = 0;
  const results: { email: string; status: string }[] = [];

  for (const user of birthdays) {
    // sendEmail: false, the dedicated birthday email below replaces the generic store-credit one.
    const res = await awardStoreCredit(user.id, BIRTHDAY_CREDIT_AMOUNT, "Happy Birthday gift", {
      sendEmail: false,
      issuedByName: "Automated · Birthday Gift",
    });
    if (!res.ok) {
      results.push({ email: user.email, status: `credit-failed: ${res.error}` });
      continue;
    }

    await db.user.update({ where: { id: user.id }, data: { lastBirthdayCreditYear: year } });

    await sendBirthdayGiftEmail({
      to: user.email,
      name: user.name?.split(" ")[0] ?? "there",
      creditAmount: BIRTHDAY_CREDIT_AMOUNT,
    }).catch((err) => console.error("[birthday-gifts] email failed:", err));

    gifted++;
    results.push({ email: user.email, status: "gifted" });
  }

  return NextResponse.json({ ok: true, checked: candidates.length, gifted, results });
}

import "server-only";

/**
 * Shared UPS API client, OAuth token (client-credentials) with a small
 * in-process cache, plus the base URL. Used by both the shipping (label) and
 * tracking modules so credentials/token handling lives in one place.
 *
 * Set UPS_API_BASE to https://wwwcie.ups.com for the UPS test environment,
 * or leave unset for production (https://onlinetools.ups.com).
 */

/** Read an env var with surrounding whitespace / CR / quotes stripped. */
function clean(v: string | undefined): string {
  if (!v) return "";
  let s = v.trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    s = s.slice(1, -1).trim();
  }
  return s;
}

export const upsClientId = () => clean(process.env.UPS_CLIENT_ID);
export const upsClientSecret = () => clean(process.env.UPS_CLIENT_SECRET);
export const upsAccountNumber = () => clean(process.env.UPS_ACCOUNT_NUMBER);

export const upsConfigured = !!(
  clean(process.env.UPS_CLIENT_ID) &&
  clean(process.env.UPS_CLIENT_SECRET) &&
  clean(process.env.UPS_ACCOUNT_NUMBER)
);

export function upsApiBase(): string {
  return clean(process.env.UPS_API_BASE) || "https://onlinetools.ups.com";
}

let cached: { token: string; expiresAt: number } | null = null;

/** Get a valid UPS OAuth access token, reusing a cached one until ~1 min before expiry. */
export async function getUpsAccessToken(): Promise<string | null> {
  if (!upsConfigured) return null;
  if (cached && cached.expiresAt > Date.now() + 60_000) return cached.token;

  const creds = Buffer.from(
    `${upsClientId()}:${upsClientSecret()}`
  ).toString("base64");

  try {
    const res = await fetch(`${upsApiBase()}/security/v1/oauth/token`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${creds}`,
        "Content-Type": "application/x-www-form-urlencoded",
        "x-merchant-id": upsAccountNumber(),
      },
      body: "grant_type=client_credentials",
      cache: "no-store",
    });
    if (!res.ok) {
      console.error("[ups] token error:", res.status, await res.text());
      return null;
    }
    const json = await res.json();
    const token: string | undefined = json.access_token;
    const expiresIn = Number(json.expires_in ?? 3600);
    if (!token) return null;
    cached = { token, expiresAt: Date.now() + expiresIn * 1000 };
    return token;
  } catch (err) {
    console.error("[ups] token request failed:", err);
    return null;
  }
}

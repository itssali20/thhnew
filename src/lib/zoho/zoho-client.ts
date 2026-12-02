import "server-only";

/**
 * Shared Zoho API client, OAuth (refresh-token grant) with a small in-process
 * token cache, plus the region-aware base URLs.
 *
 * Setup (one-time, done by a human in the Zoho API Console):
 *  1. Go to https://api-console.zoho.com → Add Client → Server-based Application.
 *  2. Note the Client ID / Client Secret.
 *  3. Generate a one-time authorization code with scope
 *     `ZohoInventory.FullAccess.all` (Zoho's OAuth playground or a manual
 *     browser redirect works), then exchange it for a refresh token:
 *       POST https://accounts.zoho.<region>/oauth/v2/token
 *       ?grant_type=authorization_code&client_id=...&client_secret=...
 *       &redirect_uri=...&code=...
 *     The response's `refresh_token` never expires (until revoked), that's
 *     the only secret this app needs going forward; it exchanges it for a new
 *     short-lived access token automatically.
 *  4. Set ZOHO_CLIENT_ID, ZOHO_CLIENT_SECRET, ZOHO_REFRESH_TOKEN, ZOHO_ORG_ID
 *     (Settings → Organization Profile in Zoho Inventory) and ZOHO_REGION
 *     (com | eu | in | com.au | jp, matches the Zoho data center they signed
 *     up on) in .env.
 */

function clean(v: string | undefined): string {
  if (!v) return "";
  let s = v.trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    s = s.slice(1, -1).trim();
  }
  return s;
}

export const zohoClientId = () => clean(process.env.ZOHO_CLIENT_ID);
export const zohoClientSecret = () => clean(process.env.ZOHO_CLIENT_SECRET);
export const zohoRefreshToken = () => clean(process.env.ZOHO_REFRESH_TOKEN);
export const zohoOrgId = () => clean(process.env.ZOHO_ORG_ID);
export const zohoRegion = () => clean(process.env.ZOHO_REGION) || "com";

export const zohoConfigured = () =>
  !!(zohoClientId() && zohoClientSecret() && zohoRefreshToken() && zohoOrgId());

export const zohoAccountsBase = () => `https://accounts.zoho.${zohoRegion()}`;
export const zohoApiBase = () => `https://www.zohoapis.${zohoRegion()}/inventory/v1`;

let cached: { token: string; expiresAt: number } | null = null;

/** Get a valid Zoho access token, refreshing (via the stored refresh token) as needed. */
export async function getZohoAccessToken(): Promise<string | null> {
  if (!zohoConfigured()) return null;
  if (cached && cached.expiresAt > Date.now() + 60_000) return cached.token;

  try {
    const params = new URLSearchParams({
      grant_type: "refresh_token",
      client_id: zohoClientId(),
      client_secret: zohoClientSecret(),
      refresh_token: zohoRefreshToken(),
    });
    const res = await fetch(`${zohoAccountsBase()}/oauth/v2/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
      cache: "no-store",
    });
    if (!res.ok) {
      console.error("[zoho] token refresh error:", res.status, await res.text());
      return null;
    }
    const json = await res.json();
    const token: string | undefined = json.access_token;
    const expiresIn = Number(json.expires_in ?? 3600);
    if (!token) return null;
    cached = { token, expiresAt: Date.now() + expiresIn * 1000 };
    return token;
  } catch (err) {
    console.error("[zoho] token refresh failed:", err);
    return null;
  }
}

/** Authenticated fetch against the Zoho Inventory API, adds token + org id. */
export async function zohoFetch(
  path: string,
  init: RequestInit = {}
): Promise<Response | null> {
  const token = await getZohoAccessToken();
  if (!token) return null;

  const url = new URL(`${zohoApiBase()}${path}`);
  if (!url.searchParams.has("organization_id")) {
    url.searchParams.set("organization_id", zohoOrgId());
  }

  return fetch(url.toString(), {
    ...init,
    headers: {
      Authorization: `Zoho-oauthtoken ${token}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
    cache: "no-store",
  });
}

// Search Console client shared by gsc.mjs and ranks.mjs (service-account key, read-only scope).
import crypto from "node:crypto";
import fs from "node:fs";

export const { GSC_KEY_FILE, GSC_SITE } = process.env;
export const gscConfigured = () => Boolean(GSC_KEY_FILE && GSC_SITE && fs.existsSync(GSC_KEY_FILE));

const cache = {};
const READ = "https://www.googleapis.com/auth/webmasters.readonly";
export const WRITE = "https://www.googleapis.com/auth/webmasters";
async function token(scope = READ) {
  if (cache[scope] && cache[scope].exp > Date.now()) return cache[scope].token;
  const key = JSON.parse(fs.readFileSync(GSC_KEY_FILE, "utf8"));
  const now = Math.floor(Date.now() / 1000);
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const unsigned = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({
    iss: key.client_email,
    scope,
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  })}`;
  const signature = crypto.sign("RSA-SHA256", Buffer.from(unsigned), key.private_key).toString("base64url");
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${signature}` }),
  });
  const json = await res.json();
  if (!json.access_token) throw new Error(`Google auth failed: ${JSON.stringify(json)}`);
  cache[scope] = { token: json.access_token, exp: Date.now() + 50 * 60e3 };
  return json.access_token;
}

export async function call(url, body, { method = "POST", scope = READ } = {}) {
  const res = await fetch(url, {
    method,
    headers: { authorization: `Bearer ${await token(scope)}`, "content-type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const textBody = await res.text();
  const json = textBody ? JSON.parse(textBody) : {};
  if (!res.ok) throw new Error(JSON.stringify(json));
  return json;
}

export const day = (offset) => new Date(Date.now() - offset * 864e5).toISOString().slice(0, 10);
export const analytics = (dimensions, days, extra = {}) =>
  call(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(GSC_SITE)}/searchAnalytics/query`, {
    startDate: day(Number(days) + 3),
    endDate: day(3),
    dimensions,
    rowLimit: 250,
    ...extra,
  });

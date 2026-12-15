import type { Metadata } from "next";
import { API_URL } from "@/app/utils/constants";
import { resolveBackendMediaUrl, type BackendMedia } from "@/app/utils/media";

/**
 * The browser tab icon (favicon) and home-screen icon come from the logo in the CMS: a branch
 * subdomain uses that branch's logo (Branches > logo), houseofsenses.vn uses the logo in Home
 * Information. /api/icon turns it into a square PNG of the size asked for, which is what Google
 * wants for the icon it shows next to search results (square, a multiple of 48 px).
 *
 * The icon links carry a version taken from the logo file, so uploading a new logo gives new
 * URLs and browsers and Google fetch it again instead of keeping the old one.
 */

export const ICON_SIZES = [48, 96, 180, 192, 512] as const;

type Logo = (BackendMedia & { updatedAt?: string; filesize?: number }) | null | undefined;

/** A short, stable version string for a logo file: changes whenever the file is replaced. */
export function logoVersion(logo: Logo): string {
  if (!logo) return "";
  const key = `${logo.url ?? logo.filename ?? ""}|${logo.updatedAt ?? ""}|${logo.filesize ?? ""}`;
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) | 0;
  return (hash >>> 0).toString(36);
}

/**
 * Metadata `icons` pointing at /api/icon, or nothing when there is no logo. With `shop`, the icon
 * of the shop downstairs' page (The Butter Club): its own logo, in its cream on black.
 */
export function siteIcons(logo: Logo, { shop = false }: { shop?: boolean } = {}): Metadata["icons"] | undefined {
  const v = logoVersion(logo);
  if (!v) return undefined;
  const at = (size: number) => `/api/icon?s=${size}&v=${v}${shop ? "&shop=1" : ""}`;
  return {
    icon: [
      { url: at(48), sizes: "48x48", type: "image/png" },
      { url: at(96), sizes: "96x96", type: "image/png" },
      { url: at(192), sizes: "192x192", type: "image/png" },
    ],
    shortcut: [{ url: at(48), type: "image/png" }],
    apple: [{ url: at(180), sizes: "180x180", type: "image/png" }],
  };
}

/** The raw logo for a request's host: the branch's on a subdomain, the group's otherwise; with `shop`, the branch's shop's logo. */
export async function logoForHost(host: string, shop = false): Promise<string | null> {
  const name = host.split(":")[0];
  const parts = name.split(".");
  const isLocal = name.endsWith("localhost");
  const sub = (isLocal ? parts.length > 1 : parts.length > 2) ? parts[0] : null;
  try {
    if (sub && sub !== "www" && sub !== "admin") {
      const res = await fetch(
        `${API_URL}/api/tenants?where[domain][equals]=${encodeURIComponent(sub)}&depth=1&limit=1&select[${shop ? "shop" : "logo"}]=true`,
        { next: { revalidate: 60 } },
      );
      if (!res.ok) return null;
      const doc = (await res.json())?.docs?.[0];
      const logo = (shop ? doc?.shop?.logo : doc?.logo) as Logo;
      return resolveBackendMediaUrl(logo) || null;
    }
    const res = await fetch(`${API_URL}/api/globals/home-information?depth=1`, { next: { revalidate: 300 } });
    if (!res.ok) return null;
    return resolveBackendMediaUrl((await res.json())?.logo as Logo) || null;
  } catch {
    return null;
  }
}

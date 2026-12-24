import { API_URL } from "@/app/utils/constants";
import { translate } from "@/app/i18n/translate";
import { SHOP_COLOR, shopHours, shopOf, shopPath } from "@/app/utils/shopPaths";
import type { Tenant } from "@/api/queries";
import type { Lang } from "./i18n";

/**
 * The House of Senses restaurants, for the branch list in the header and footer: the same CMS
 * records as the other sites' "Homes". Server only (the Vietnamese address dictionary is large).
 */
export interface Branch {
  id: string;
  name: string;
  /** Subdomain: "red-bistro" */
  domain: string;
  /** Its home page in this language: "/" or "/vi" */
  path: string;
  color?: string;
  address?: string;
  phone?: string;
  hours: { status?: string; openingHours?: string; weekendHours?: string | null };
  /** The small shop at the same address (Butter Club at Red Bistro) */
  shop?: { name: string; path: string; hours: string; color: string };
}

const FIELDS = ["name", "domain", "mainColor", "status", "address", "phone", "openingHours", "weekendHours", "shop", "vi"];

export async function fetchBranches(lang: Lang): Promise<Branch[]> {
  let docs: Tenant[] = [];
  try {
    const select = FIELDS.map((f) => `select[${f}]=true`).join("&");
    const res = await fetch(`${API_URL}/api/tenants?depth=0&limit=50&${select}`, { next: { revalidate: 60, tags: ["recolte"] } });
    if (res.ok) docs = ((await res.json()) as { docs?: Tenant[] }).docs ?? [];
  } catch {
    // The list is left out while the CMS cannot be read
  }
  return docs.map((d) => {
    const shop = shopOf(d);
    const to: Lang = lang === "vi" && d.vi?.enabled ? "vi" : "en";
    return {
      id: d.id,
      name: d.name,
      domain: d.domain,
      path: to === "vi" ? "/vi" : "/",
      color: d.mainColor || undefined,
      address: d.address ? translate(d.address, lang) : undefined,
      phone: d.phone || undefined,
      hours: { status: d.status, openingHours: d.openingHours, weekendHours: d.weekendHours },
      shop: shop ? { name: shop.name.replace(/^the\s+/i, ""), path: shopPath(shop, to), hours: shopHours(shop, lang), color: SHOP_COLOR } : undefined,
    };
  });
}

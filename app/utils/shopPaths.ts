import type { Tenant, TenantShop } from "@/api/queries";
import type { CmsMedia } from "@/api/queries";
import type { Lang } from "@/app/i18n/translate";

/**
 * Addresses of the shop downstairs (The Butter Club at Red Bistro): /<slug> and /vi/<slug>.
 * No server code here, so client components (the branch list on houseofsenses.vn) can use it.
 */

/** The branch's shop, when its page is switched on */
export function shopOf(tenant: Pick<Tenant, "shop"> | null | undefined): (TenantShop & { slug: string; name: string }) | null {
  const shop = tenant?.shop;
  if (!shop?.enabled || !shop.slug) return null;
  return { ...shop, slug: shop.slug, name: shop.name?.trim() || "The Butter Club" };
}

export function shopPath(shop: { slug: string }, lang: Lang): string {
  return lang === "vi" ? `/vi/${shop.slug}` : `/${shop.slug}`;
}

/** Is this address the shop page? ("butter-club" → en, "vi/butter-club" → vi) */
export function parseShopPath(tenant: Pick<Tenant, "shop" | "vi">, slug: string[]): Lang | null {
  const shop = shopOf(tenant);
  if (!shop) return null;
  if (slug.length === 1 && slug[0] === shop.slug) return "en";
  if (slug.length === 2 && slug[0] === "vi" && slug[1] === shop.slug && tenant.vi?.enabled) return "vi";
  return null;
}


export interface ShopBake {
  key: string;
  name: string;
  note?: string;
  price?: string;
  photo?: CmsMedia | null;
}

/** The shop's bakes (CMS "Our bakes") in the page's language; English falls back to the Vietnamese */
export function shopBakes(shop: Pick<TenantShop, "bakes"> | null | undefined, lang: Lang): ShopBake[] {
  return (shop?.bakes ?? []).flatMap((it, i) => {
    const name = (lang === "vi" ? it.nameVi : it.name || it.nameVi)?.trim();
    const note = (lang === "vi" ? it.noteVi : it.note || it.noteVi)?.trim();
    return name ? [{ key: it.id || String(i), name, note: note || undefined, price: it.price?.trim() || undefined, photo: it.photo }] : [];
  });
}

/** The shop's own colour in branch lists: the butter yellow of its logo, deepened so it reads on light paper */
export const SHOP_COLOR = "oklch(66% 0.135 78)";

/** The shop's opening hours (CMS "Opening hours") in the page's language, falling back to the English */
export function shopHours(shop: Pick<TenantShop, "hours" | "hoursVi"> | null | undefined, lang: Lang): string {
  if (!shop) return "";
  return ((lang === "vi" ? shop.hoursVi : shop.hours) || shop.hours || shop.hoursVi || "").trim();
}

/** A full stop after the hours, unless they already end in punctuation or an emoji */
export function endSentence(text: string): string {
  return /[\p{L}\p{N})]$/u.test(text) ? `${text}.` : text;
}

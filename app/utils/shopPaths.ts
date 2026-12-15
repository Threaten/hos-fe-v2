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
  photos: CmsMedia[];
  /** On today (only meaningful when shopTodayKnown) */
  today: boolean;
}

/** The day in Saigon (YYYY-MM-DD) of a time */
export function saigonDay(t: string | number | Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(t));
}

/** Whether the "On today" ticks were set today (Saigon) and tick at least one bake */
export function shopTodayKnown(shop: Pick<TenantShop, "bakes" | "todayDate"> | null | undefined, now: Date = new Date()): boolean {
  if (!shop?.todayDate || !(shop.bakes ?? []).some((b) => b.today)) return false;
  return saigonDay(shop.todayDate) === saigonDay(now);
}

/** The shop's bakes (CMS "Our bakes") in the page's language; English falls back to the Vietnamese */
export function shopBakes(shop: Pick<TenantShop, "bakes"> | null | undefined, lang: Lang): ShopBake[] {
  return (shop?.bakes ?? []).flatMap((it, i) => {
    const name = (lang === "vi" ? it.nameVi : it.name || it.nameVi)?.trim();
    const note = (lang === "vi" ? it.noteVi : it.note || it.noteVi)?.trim();
    return name ? [{ key: it.id || String(i), name, note: note || undefined, price: it.price?.trim() || undefined, photos: (it.photos ?? []).filter((p): p is CmsMedia => !!p && typeof p === "object"), today: !!it.today }] : [];
  });
}

/** The shop's own colour in branch lists: the butter yellow of its logo, deepened so it reads on light paper */
export const SHOP_COLOR = "oklch(66% 0.135 78)";

/** The logo's own butter cream, for text on black (the shop's announcement bar) */
export const SHOP_CREAM = "oklch(93.5% 0.075 92)";

/** The shop's opening hours (CMS "Opening hours") in the page's language, falling back to the English */
export function shopHours(shop: Pick<TenantShop, "hours" | "hoursVi"> | null | undefined, lang: Lang): string {
  if (!shop) return "";
  return ((lang === "vi" ? shop.hoursVi : shop.hours) || shop.hours || shop.hoursVi || "").trim();
}

/** A full stop after the hours, unless they already end in punctuation or an emoji */
export function endSentence(text: string): string {
  return /[\p{L}\p{N})]$/u.test(text) ? `${text}.` : text;
}

import type { Tenant, TenantShop } from "@/api/queries";
import type { CmsMedia } from "@/api/queries";
import type { Lang } from "@/app/i18n/translate";

/**
 * Addresses of the shop downstairs (The Butter Club at Red Bistro): /<slug> and /vi/<slug>.
 * No server code here, so client components (the branch list on houseofsenses.vn) can use it.
 */

/** A post older than this no longer counts as "today's bakes" */
export const FRESH_DAYS = 5;

export interface ShopPost {
  id: string;
  text?: string | null;
  images?: CmsMedia[] | null;
  postedAt: string;
  permalink?: string | null;
}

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


/** The day in Saigon (YYYY-MM-DD) of a time */
const saigonDay = (t: Date | string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(t));

export interface TodaysBakes {
  /** true when dated today, false when dated yesterday */
  today: boolean;
  date: string;
  items: { key: string; name: string; price?: string }[];
}

/**
 * The bakes typed in under "Today's bakes", in the page's language: shown on the day they are
 * dated and the next day (a late update still counts), never older ones.
 */
export function todaysBakes(shop: Pick<TenantShop, "today"> | null | undefined, lang: Lang, now = new Date()): TodaysBakes | null {
  const date = shop?.today?.date;
  const items = (shop?.today?.items ?? []).flatMap((it, i) => {
    const name = (lang === "vi" ? it.nameVi : it.name || it.nameVi)?.trim();
    return name ? [{ key: it.id || String(i), name, price: it.price?.trim() || undefined }] : [];
  });
  if (!date || !items.length) return null;
  const day = saigonDay(date);
  const today = saigonDay(now);
  const yesterday = saigonDay(new Date(now.getTime() - 86_400_000));
  if (day !== today && day !== yesterday) return null;
  return { today: day === today, date, items };
}

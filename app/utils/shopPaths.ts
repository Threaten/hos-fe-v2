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


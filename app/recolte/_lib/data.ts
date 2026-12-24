import { API_URL } from "@/app/utils/constants";
import type { CmsMedia } from "@/api/queries";
import type { CmsRichText } from "@/app/components/CmsText";
import type { Lang } from "./i18n";

/**
 * Bonne Saison (bonnesaison.houseofsenses.vn): the House of Senses brand of jams, sauces and
 * syrups. Everything comes from the CMS group "Bonne Saison": products, categories and the
 * global "Site & checkout". Server-side only.
 *
 * Every text an editor writes has an English twin in the CMS (<name>En). For the English site the
 * fetchers put the twin in place of the Vietnamese, wherever it is filled in, so the pages simply
 * read `name`, `title`, `story`… in the page's language.
 */

export const RECOLTE_URL = "https://bonnesaison.houseofsenses.vn";

export type Stock = "in" | "low" | "out" | "preorder";
export type Badge = "new" | "limited" | "best" | "gift" | "no-sugar";

export interface RecolteCategory {
  id: string;
  name: string;
  nameEn?: string | null;
  /** The small French name beside it ("Confitures") */
  nameFr?: string | null;
  intro?: string | null;
  slug: string;
  order?: number | null;
}

export interface RecolteProduct {
  id: string;
  name: string;
  nameFr?: string | null;
  tagline?: string | null;
  price: number;
  comparePrice?: number | null;
  size?: string | null;
  photos?: (CmsMedia | string)[] | null;
  description?: CmsRichText;
  color?: string | null;
  origin?: string | null;
  sugar?: string | null;
  ingredients?: string | null;
  pairing?: string | null;
  storage?: string | null;
  shelfLife?: string | null;
  season?: string[] | null;
  badges?: Badge[] | null;
  category?: RecolteCategory | string | null;
  stock?: Stock | null;
  featured?: boolean | null;
  batch?: string | null;
  slug: string;
  meta?: { title?: string | null; description?: string | null } | null;
}

type Titled = { title?: string | null; text?: string | null; image?: CmsMedia | string | null };

export interface RecolteSite {
  /** Whether the shop takes orders yet: read it through isShopOpen */
  shopOpen?: boolean | null;
  announcement?: { enabled?: boolean | null; message?: string | null } | null;
  hero?: { eyebrow?: string | null; title?: string | null; text?: string | null; image?: CmsMedia | string | null } | null;
  promises?: Titled[] | null;
  process?: Titled[] | null;
  pairings?: (Titled & { product?: RecolteProduct | string | null })[] | null;
  gifts?: Titled | null;
  storyTitle?: string | null;
  story?: CmsRichText;
  storyImage?: CmsMedia | string | null;
  signature?: string | null;
  faq?: { question: string; answer: string }[] | null;
  shippingFee?: number | null;
  freeShippingFrom?: number | null;
  shippingNote?: string | null;
  pickupAddress?: string | null;
  cod?: boolean | null;
  online?: { sandbox?: boolean | null; momo?: boolean | null; zalopay?: boolean | null; vnpay?: boolean | null; card?: boolean | null } | null;
  bank?: { bankId?: string | null; accountNumber?: string | null; accountName?: string | null } | null;
  phone?: string | null;
  zalo?: string | null;
  email?: string | null;
  instagram?: string | null;
  facebook?: string | null;
  logo?: CmsMedia | string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  shareImage?: CmsMedia | string | null;
}

const filled = (v: unknown): boolean => {
  if (v == null || v === "") return false;
  if (typeof v === "string") return v.trim() !== "";
  if (typeof v === "object" && "root" in (v as object)) return /"text":"[^"]*\S/.test(JSON.stringify(v));
  return true;
};

/** For English: every `xEn` that is filled in replaces `x`, all the way down (rows, groups, related products) */
export function localize<T>(value: T, lang: Lang): T {
  if (lang === "vi" || value == null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((v) => localize(v, lang)) as T;
  if ("root" in (value as object)) return value;
  const src = value as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(src)) out[k] = localize(v, lang);
  for (const [k, v] of Object.entries(src)) {
    if (k.endsWith("En") && k.length > 2 && filled(v)) out[k.slice(0, -2)] = localize(v, lang);
  }
  return out as T;
}

async function get<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_URL}/api/${path}`, { next: { revalidate: 60, tags: ["recolte"] } });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function fetchSite(lang: Lang = "vi"): Promise<RecolteSite> {
  return localize((await get<RecolteSite>("globals/recolte-site?depth=2")) ?? {}, lang);
}

/**
 * Whether the shop takes orders yet: the "Shop open" tick in the CMS (Bonne Saison → Site & checkout).
 * While it is off, or the CMS cannot be read, the "opening soon" popup shows and the basket and
 * checkout say so instead of asking for details. The CMS itself refuses the orders, at once; pages
 * follow the tick within a minute or two. Orders already placed can still be tracked and paid.
 */
export const isShopOpen = (site: RecolteSite) => site.shopOpen === true;

export async function fetchCategories(lang: Lang = "vi"): Promise<RecolteCategory[]> {
  const res = await get<{ docs: RecolteCategory[] }>("recolte-categories?limit=50&sort=order&depth=0");
  return localize(res?.docs ?? [], lang);
}

export async function fetchProducts(lang: Lang = "vi"): Promise<RecolteProduct[]> {
  const res = await get<{ docs: RecolteProduct[] }>(
    "recolte-products?limit=200&sort=order&depth=1&where[published][equals]=true",
  );
  return (localize(res?.docs ?? [], lang) as RecolteProduct[]).map((p) => inLang(p, lang));
}

/** The batch is written once, in Vietnamese ("Mẻ 14 · 12/2026"): say "Batch" on the English site */
const inLang = (p: RecolteProduct, lang: Lang): RecolteProduct =>
  lang === "en" && p.batch ? { ...p, batch: p.batch.replace(/^Mẻ\s*/i, "Batch ") } : p;

export async function fetchProduct(slug: string, lang: Lang = "vi"): Promise<RecolteProduct | null> {
  const res = await get<{ docs: RecolteProduct[] }>(
    `recolte-products?limit=1&depth=1&where[published][equals]=true&where[slug][equals]=${encodeURIComponent(slug)}`,
  );
  const p = localize(res?.docs?.[0] ?? null, lang);
  return p ? inLang(p, lang) : null;
}

/** The ways to pay the checkout offers (the CMS checks the same rules: collections/Recolte/payments.ts) */
export type PaymentMethod = "cod" | "bank" | "momo" | "zalopay" | "vnpay" | "card";
export const ONLINE: PaymentMethod[] = ["momo", "zalopay", "vnpay", "card"];
export const sandboxOn = (site: RecolteSite) => site.online?.sandbox !== false;
export function paymentMethods(site: RecolteSite): PaymentMethod[] {
  const out: PaymentMethod[] = [];
  if (site.cod !== false) out.push("cod");
  if (site.bank?.accountNumber || sandboxOn(site)) out.push("bank");
  if (sandboxOn(site)) for (const m of ONLINE) if (site.online?.[m as "momo"] !== false) out.push(m);
  return out;
}

export const isMedia = (m: unknown): m is CmsMedia => Boolean(m && typeof m === "object" && "url" in (m as object));

export const categoryOf = (p: RecolteProduct): RecolteCategory | null =>
  p.category && typeof p.category === "object" ? p.category : null;

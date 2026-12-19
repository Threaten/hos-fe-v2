import { resolveBackendMediaUrl } from "@/app/utils/media";
import type { CmsMedia } from "@/api/queries";
import { categoryOf, isMedia, type RecolteProduct } from "./data";

/** Bottle or jar, as the size says ("250ml · chai", "180g · hũ"); otherwise sauces and syrups are bottles */
export type Kind = "jar" | "bottle" | "box";

export const kindOf = (p: RecolteProduct): Kind => {
  const size = p.size ?? "";
  const cat = categoryOf(p)?.slug ?? "";
  if (cat === "hop-qua" || /hộp|box/i.test(size)) return "box";
  if (/chai|bottle|\d\s*ml\b/i.test(size)) return "bottle";
  if (/hũ|jar/i.test(size)) return "jar";
  return cat === "xot" || cat === "siro" ? "bottle" : "jar";
};

export const photosOf = (p: RecolteProduct): CmsMedia[] => (p.photos ?? []).filter(isMedia);

export const coverOf = (p: RecolteProduct): string | null => {
  const first = photosOf(p)[0];
  return first ? resolveBackendMediaUrl(first) || null : null;
};

/** What the basket keeps of a product */
export const cartItem = (p: RecolteProduct) => ({
  id: p.id,
  slug: p.slug,
  name: p.name,
  price: p.price,
  size: p.size ?? null,
  color: p.color ?? null,
  image: coverOf(p),
  kind: kindOf(p),
});

/**
 * Deals the products out one category at a time (a jam, a sauce, a syrup, a box, then the next
 * jam…), keeping each category's own order, so the first row of any shelf shows every kind.
 */
export function mixByCategory<T extends RecolteProduct>(products: T[]): T[] {
  const groups = new Map<string, T[]>();
  for (const p of products) {
    const key = (p.category && typeof p.category === "object" ? p.category.id : p.category) ?? "";
    const list = groups.get(String(key)) ?? [];
    list.push(p);
    groups.set(String(key), list);
  }
  const lists = [...groups.values()];
  const out: T[] = [];
  for (let i = 0; out.length < products.length; i++) for (const l of lists) if (l[i]) out.push(l[i]);
  return out;
}

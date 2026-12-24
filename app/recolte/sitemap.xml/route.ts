import { RECOLTE_URL, categoryOf, fetchCategories, fetchProducts } from "../_lib/data";
import { href, shelfHref } from "../_lib/i18n";
import { POLICY_SLUGS } from "../_lib/policies";

export const revalidate = 3600;

/** Every public page in Vietnamese, each with its English twin as an alternate */
export async function GET() {
  const [products, categories] = await Promise.all([fetchProducts(), fetchCategories()]);
  const shelves = categories.filter((c) => products.some((p) => categoryOf(p)?.id === c.id));
  const paths = ["/", "/san-pham", "/cau-chuyen", "/hoi-dap", "/qua-tet", ...POLICY_SLUGS.map((s) => `/chinh-sach/${s}`), ...products.map((p) => `/san-pham/${p.slug}`)];
  const url = (lang: "vi" | "en", p: string) => `${RECOLTE_URL}${href(lang, p)}`;
  const line = (loc: string, vi: string, en: string) =>
    `  <url><loc>${loc}</loc><xhtml:link rel="alternate" hreflang="vi" href="${vi}"/><xhtml:link rel="alternate" hreflang="en" href="${en}"/></url>`;
  const pages = [
    ...paths.map((p) => [url("vi", p), url("en", p)]),
    ...shelves.map((c) => [`${RECOLTE_URL}${shelfHref("vi", c.slug)}`, `${RECOLTE_URL}${shelfHref("en", c.slug)}`]),
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pages.flatMap(([vi, en]) => [line(vi, vi, en), line(en, vi, en)]).join("\n")}
</urlset>`;
  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}

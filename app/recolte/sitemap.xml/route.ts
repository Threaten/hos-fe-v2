import { RECOLTE_URL, fetchProducts } from "../_lib/data";
import { href } from "../_lib/i18n";
import { POLICY_SLUGS } from "../_lib/policies";

export const revalidate = 3600;

/** Every public page in Vietnamese, each with its English twin as an alternate */
export async function GET() {
  const products = await fetchProducts();
  const paths = ["/", "/san-pham", "/cau-chuyen", "/hoi-dap", "/qua-tet", ...POLICY_SLUGS.map((s) => `/chinh-sach/${s}`), ...products.map((p) => `/san-pham/${p.slug}`)];
  const url = (lang: "vi" | "en", p: string) => `${RECOLTE_URL}${href(lang, p)}`;
  const entry = (lang: "vi" | "en", p: string) =>
    `  <url><loc>${url(lang, p)}</loc><xhtml:link rel="alternate" hreflang="vi" href="${url("vi", p)}"/><xhtml:link rel="alternate" hreflang="en" href="${url("en", p)}"/></url>`;
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${paths.flatMap((p) => [entry("vi", p), entry("en", p)]).join("\n")}
</urlset>`;
  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}

import { RECOLTE_URL } from "../_lib/data";

const PRIVATE = ["/gio-hang", "/dat-hang/", "/thanh-toan/", "/tra-cuu", "/en/cart", "/en/order/", "/en/pay/", "/en/track"];

export function GET() {
  return new Response(`User-agent: *\nAllow: /\n${PRIVATE.map((p) => `Disallow: ${p}`).join("\n")}\n\nSitemap: ${RECOLTE_URL}/sitemap.xml\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

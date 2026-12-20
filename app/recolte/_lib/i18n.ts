/**
 * The two languages of Bonne Saison and their addresses. Vietnamese is the site as it was
 * (bonnesaison.houseofsenses.vn/san-pham/…); English lives under /en with English words
 * (/en/shop/…). The pages themselves are the same files (app/recolte/[lang]/…), in Vietnamese
 * folders: the middleware turns an address into the folder, href() turns a folder into an address.
 * No server code here: the middleware and client components use it too.
 */
export type Lang = "vi" | "en";
export const LANGS: Lang[] = ["vi", "en"];
export const isLang = (v: unknown): v is Lang => v === "vi" || v === "en";

/** The site's folders and their English address */
const EN: Record<string, string> = {
  "san-pham": "shop",
  "gio-hang": "cart",
  "cau-chuyen": "story",
  "hoi-dap": "faq",
  "dat-hang": "order",
  "thanh-toan": "pay",
  "tra-cuu": "track",
  "chinh-sach": "policies",
  "qua-tet": "tet-gifts",
};
const VI: Record<string, string> = Object.fromEntries(Object.entries(EN).map(([vi, en]) => [en, vi]));

/** href("en", "/san-pham/mut-dau?loai=mut#x") → "/en/shop/mut-dau?loai=mut#x"; Vietnamese stays as it is */
export function href(lang: Lang, path: string): string {
  if (lang === "vi") return path;
  const [, pathname = "", rest = ""] = path.match(/^([^?#]*)(.*)$/) ?? [];
  const segs = pathname.split("/").filter(Boolean);
  if (segs[0] && EN[segs[0]]) segs[0] = EN[segs[0]];
  return `/en${segs.length ? `/${segs.join("/")}` : ""}${rest}`;
}

/** An address → its language and the folder path ("/en/shop/x" → en, "/san-pham/x") */
export function parsePath(pathname: string): { lang: Lang; path: string } {
  const segs = pathname.split("/").filter(Boolean);
  if (segs[0] !== "en") return { lang: "vi", path: `/${segs.join("/")}` };
  segs.shift();
  if (segs[0] && VI[segs[0]]) segs[0] = VI[segs[0]];
  return { lang: "en", path: `/${segs.join("/")}` };
}

/** The same page in the other language */
export const switchLang = (pathname: string, to: Lang) => href(to, parsePath(pathname).path);

/** The query word for a shelf: ?loai=xot in Vietnamese, ?type=xot in English */
export const shelfParam = (lang: Lang) => (lang === "en" ? "type" : "loai");
export const shelfHref = (lang: Lang, slug?: string) => href(lang, slug ? `/san-pham?${shelfParam(lang)}=${slug}` : "/san-pham");

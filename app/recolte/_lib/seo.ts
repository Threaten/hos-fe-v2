import { RECOLTE_URL } from "./data";
import { href, type Lang } from "./i18n";

/** canonical + hreflang for a page, from its folder path ("/san-pham/x") */
export function alternatesFor(lang: Lang, path: string) {
  return {
    canonical: href(lang, path),
    languages: { vi: `${RECOLTE_URL}${href("vi", path)}`, en: `${RECOLTE_URL}${href("en", path)}`, "x-default": `${RECOLTE_URL}${href("vi", path)}` },
  };
}

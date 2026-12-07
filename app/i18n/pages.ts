import type { Lang } from "./translate";

/**
 * The site pages and their address in each language. The Vietnamese pages are the English
 * ones with every text looked up in vi.json (translate.ts); only the address differs.
 * The menu has one page for both languages: the menu itself is bilingual.
 * Articles (utils/articles.ts) and the legal pages (utils/privacy.ts) keep their own paths.
 */
export type PageKey = "home" | "about" | "contact" | "gallery" | "reservation" | "menu";

const PATHS: Record<PageKey, Record<Lang, string>> = {
  home: { en: "/", vi: "/vi" },
  about: { en: "/about", vi: "/vi/gioi-thieu" },
  contact: { en: "/contact", vi: "/vi/lien-he" },
  gallery: { en: "/gallery", vi: "/vi/hinh-anh" },
  reservation: { en: "/reservation", vi: "/vi/dat-ban" },
  menu: { en: "/menu", vi: "/menu" },
};

/** "/vi/gioi-thieu" for pagePath("about", "vi") */
export function pagePath(key: PageKey, lang: Lang): string {
  return PATHS[key][lang];
}

/** Which page an address is ("/about", "/vi/lien-he", "home", ...), or null for any other page */
export function pageOfPath(pathname: string): { key: PageKey; lang: Lang } | null {
  const path = "/" + pathname.replace(/^\/+|\/+$/g, "");
  if (path === "/home") return { key: "home", lang: "en" };
  for (const key of Object.keys(PATHS) as PageKey[]) {
    if (key === "menu") continue;
    for (const lang of ["en", "vi"] as const) if (PATHS[key][lang] === path) return { key, lang };
  }
  if (path === PATHS.menu.en) return { key: "menu", lang: "en" };
  return null;
}

/** Path segments of a Vietnamese page ("gioi-thieu") → the English page key it shows */
export function pageOfViSlug(slug: string[]): PageKey | null {
  if (slug[0] !== "vi" || slug.length !== 2) return null;
  const found = pageOfPath(`/vi/${slug[1]}`);
  return found && found.lang === "vi" ? found.key : null;
}

/** The pages with a Vietnamese address of their own (for the sitemap and hreflang) */
export const TRANSLATED_PAGES: PageKey[] = ["home", "about", "contact", "gallery", "reservation"];

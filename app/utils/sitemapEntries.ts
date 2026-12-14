import type { MetadataRoute } from "next";
import { TENANT_PAGES } from "@/app/utils/seo";
import { tenantSiteUrl } from "@/app/utils/tenantServer";
import { articlePath, type Article } from "@/app/utils/articles";
import { pagePath, TRANSLATED_PAGES } from "@/app/i18n/pages";
import { shopOf, shopPath } from "@/app/utils/shopPaths";
import type { Tenant } from "@/api/queries";

/** Branch pages to list, most important first */
const PAGE_PRIORITY: Record<string, number> = {
  "": 1.0,
  menu: 0.9,
  reservation: 0.9,
  about: 0.7,
  contact: 0.7,
  gallery: 0.6,
};

/** Sitemap entries for one branch (indexable pages only) */
export function tenantSitemapEntries(
  domain: string,
  updatedAt?: string,
  /** The branch's Vietnamese page (/vi) is live */
  hasVietnamese = false,
): MetadataRoute.Sitemap {
  const base = tenantSiteUrl(domain);
  const lastModified = updatedAt ? new Date(updatedAt) : undefined;
  const pages = Object.entries(PAGE_PRIORITY);
  if (hasVietnamese) {
    pages.splice(1, 0, ["vi", 0.9]);
    // The other pages in Vietnamese, at their own addresses (/vi/gioi-thieu, ...), just below their English page
    for (const key of TRANSLATED_PAGES) {
      if (key === "home") continue;
      const english = pages.findIndex(([path]) => path === key);
      pages.splice(english + 1, 0, [pagePath(key, "vi").slice(1), PAGE_PRIORITY[key] ?? 0.6]);
    }
  }
  return pages
    .filter(([path]) => !path || path.startsWith("vi") || !TENANT_PAGES[path]?.noIndex)
    .map(([path, priority]) => ({
      url: path ? `${base}/${path}` : `${base}/`,
      ...(lastModified ? { lastModified } : {}),
      priority,
    }));
}

/** The shop downstairs' page (The Butter Club), in each language the branch has */
export function shopSitemapEntries(domain: string, branch: Pick<Tenant, "shop" | "vi">): MetadataRoute.Sitemap {
  const shop = shopOf(branch);
  if (!shop) return [];
  const base = tenantSiteUrl(domain);
  return (branch.vi?.enabled ? (["en", "vi"] as const) : (["en"] as const)).map((lang) => ({ url: `${base}${shopPath(shop, lang)}`, priority: 0.6 }));
}

/** The article list pages (a language only once it has an article) and every published article */
export function articleSitemapEntries(domain: string, articles: Article[]): MetadataRoute.Sitemap {
  const base = tenantSiteUrl(domain);
  const out: MetadataRoute.Sitemap = [];
  for (const lang of ["vi", "en"] as const) {
    const ofLang = articles.filter((a) => a.language === lang);
    if (!ofLang.length) continue;
    out.push({ url: `${base}${articlePath(lang)}`, lastModified: new Date(ofLang[0].updatedAt ?? ofLang[0].publishedAt), priority: 0.7 });
    for (const a of ofLang) {
      out.push({ url: `${base}${articlePath(lang, a.slug)}`, lastModified: new Date(a.updatedAt ?? a.publishedAt), priority: 0.6 });
    }
  }
  return out;
}

const escapeXml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Serialise entries as sitemap XML (for route handlers that can't use sitemap.ts) */
export function toSitemapXml(entries: MetadataRoute.Sitemap): string {
  const urls = entries
    .map((e) => {
      const lastmod = e.lastModified
        ? `<lastmod>${new Date(e.lastModified).toISOString()}</lastmod>`
        : "";
      const priority = e.priority != null ? `<priority>${e.priority.toFixed(1)}</priority>` : "";
      return `<url><loc>${escapeXml(e.url)}</loc>${lastmod}${priority}</url>`;
    })
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`;
}

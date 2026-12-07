import { API_URL } from "@/app/utils/constants";
import type { CmsRichText } from "@/app/components/CmsText";
import type { Lang } from "@/app/i18n/translate";

/**
 * A branch's articles (CMS: Articles). Each is written in one language: Vietnamese ones live at
 * /vi/bai-viet/<slug>, English ones at /journal/<slug>, each language with its own list page.
 */
export type ArticleImage = { url?: string; filename?: string; alt?: string | null; width?: number | null; height?: number | null };

export interface Article {
  id: string;
  title: string;
  slug: string;
  language: Lang;
  excerpt?: string | null;
  cover?: ArticleImage | string | null;
  body?: CmsRichText;
  metaTitle?: string | null;
  metaDescription?: string | null;
  publishedAt: string;
  updatedAt?: string;
  /** The same article in the other language (CMS: "Same article in the other language") */
  translation?: Pick<Article, "slug" | "language" | "_status"> | string | null;
  _status?: "draft" | "published";
}

/** The list page of a language: "journal" or "vi/bai-viet" (no leading slash) */
export const ARTICLE_LIST_PATH: Record<Lang, string> = { en: "journal", vi: "vi/bai-viet" };

/** "/journal" or "/journal/<slug>", "/vi/bai-viet" or "/vi/bai-viet/<slug>" */
export function articlePath(lang: Lang, slug?: string): string {
  return `/${ARTICLE_LIST_PATH[lang]}${slug ? `/${slug}` : ""}`;
}

/** Which article page an address is: the list, one article, or neither */
export function parseArticlePath(slug: string[]): { lang: Lang; slug?: string } | null {
  if (slug[0] === "journal" && slug.length <= 2) return { lang: "en", slug: slug[1] };
  if (slug[0] === "vi" && slug[1] === "bai-viet" && slug.length <= 3) return { lang: "vi", slug: slug[2] };
  return null;
}

/** The published version of an article in the other language, or null */
export function translationOf(article: Pick<Article, "language" | "translation">): { lang: Lang; slug: string } | null {
  const other = article.translation;
  if (!other || typeof other !== "object" || !other.slug || other.language === article.language) return null;
  if (other._status && other._status !== "published") return null;
  return { lang: other.language, slug: other.slug };
}

export const coverOf = (article: Pick<Article, "cover">): ArticleImage | null =>
  article.cover && typeof article.cover === "object" && article.cover.url ? article.cover : null;

/** "6 December 2026" / "6 tháng 12, 2026" */
export function articleDate(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(lang === "vi" ? "vi-VN" : "en-GB", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(iso));
}

const LIST_FIELDS = "select[title]=true&select[slug]=true&select[excerpt]=true&select[cover]=true&select[publishedAt]=true&select[language]=true&select[updatedAt]=true";

/** Published articles of a branch in one language (all languages when `lang` is omitted), newest first */
export async function fetchArticlesServer(branchId: string, lang?: Lang, limit = 100): Promise<Article[]> {
  const where = [
    `where[branch][equals]=${encodeURIComponent(branchId)}`,
    `where[_status][equals]=published`,
    lang ? `where[language][equals]=${lang}` : "",
  ]
    .filter(Boolean)
    .join("&");
  try {
    const res = await fetch(`${API_URL}/api/articles?${where}&sort=-publishedAt&limit=${limit}&depth=1&${LIST_FIELDS}`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return [];
    return ((await res.json())?.docs ?? []) as Article[];
  } catch {
    return [];
  }
}

/** One published article by its address, or null */
export async function fetchArticleServer(branchId: string, lang: Lang, slug: string): Promise<Article | null> {
  try {
    const res = await fetch(
      `${API_URL}/api/articles?where[branch][equals]=${encodeURIComponent(branchId)}&where[language][equals]=${lang}&where[slug][equals]=${encodeURIComponent(slug)}&where[_status][equals]=published&limit=1&depth=1`,
      { next: { revalidate: 60 } },
    );
    if (!res.ok) return null;
    return ((await res.json())?.docs?.[0] ?? null) as Article | null;
  } catch {
    return null;
  }
}

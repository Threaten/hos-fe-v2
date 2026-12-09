import Link from "next/link";
import { tidyBreaks } from "@/app/utils/keepNames";
import Tile from "../components/Tile";
import CTA from "../components/CTA";
import { format, type Lang } from "@/app/i18n/translate";
import { articleDate, articlePath, coverOf, type Article } from "@/app/utils/articles";
import { resolveBackendMediaUrl } from "@/app/utils/media";
import { displayName } from "@/app/utils/tenantServer";

/** One article in a list: photo, date, title, summary; the whole entry is the link */
export function ArticleEntry({ article, lang, headingLevel = "h2", priority = false }: {
  article: Article;
  lang: Lang;
  headingLevel?: "h2" | "h3";
  priority?: boolean;
}) {
  const cover = coverOf(article);
  const Heading = headingLevel;
  return (
    <Link href={articlePath(lang, article.slug)} className="group block" data-reveal>
      {cover && (
        <Tile
          src={resolveBackendMediaUrl(cover) || undefined}
          alt={cover.alt || article.title}
          aspect="3 / 2"
          priority={priority}
          sizes="(max-width: 768px) 92vw, 40vw"
        />
      )}
      <p className={`hs-label ${cover ? "mt-4" : ""}`}>
        <time dateTime={article.publishedAt}>{articleDate(article.publishedAt, lang)}</time>
      </p>
      <Heading className="hs-title mt-2 transition-colors duration-300 group-hover:text-[var(--pen)]">{tidyBreaks(article.title)}</Heading>
      {article.excerpt?.trim() && <p className="hs-meta mt-3 max-w-[52ch]">{article.excerpt}</p>}
    </Link>
  );
}

/** /journal (English) and /vi/bai-viet (Vietnamese): the branch's articles, newest first */
export default function ArticleList({ tenantName, lang, articles }: { tenantName: string; lang: Lang; articles: Article[] }) {
  const t = (key: string, values?: Record<string, string>) => format(key, values, lang);
  const name = displayName(tenantName);
  return (
    <div>
      <section className="hs-shell pt-8 md:pt-12 pb-8 md:pb-12" aria-labelledby="journal-heading">
        <div className="hs-main grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(0,300px)] gap-x-10 gap-y-8 items-start">
          <h1 id="journal-heading" className="hs-hero animate-rise text-center lg:text-left">
            {t("journal")}
          </h1>
          <p
            className="text-[1.1875rem] leading-[1.25] tracking-[-0.015em] xl:pt-3 text-center lg:text-left max-w-[34ch] mx-auto lg:mx-0 animate-rise"
            style={{ color: "var(--pen)" }}
          >
            {t("Evenings, dishes and occasions at {name}.", { name })}
          </p>
        </div>
      </section>

      <section className="hs-shell" aria-label={t("Articles")}>
        <h2 className="hs-label mb-8 lg:mb-0">
          <span className="hs-rail-sticky block">{t("Articles")}</span>
        </h2>
        <div className="hs-main">
          {articles.length === 0 ? (
            <p className="hs-lead">{t("Nothing written yet. Come back soon.")}</p>
          ) : (
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-[clamp(24px,3vw,48px)] gap-y-14" data-reveal-stagger>
              {articles.map((article, i) => (
                <li key={article.id}>
                  <ArticleEntry article={article} lang={lang} priority={i < 2} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
      <CTA />
    </div>
  );
}

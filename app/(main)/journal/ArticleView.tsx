import Link from "next/link";
import { tidyBreaks } from "@/app/utils/keepNames";
import Tile from "../components/Tile";
import CTA from "../components/CTA";
import RichTextRenderer from "@/app/components/RichTextRenderer";
import { ArticleEntry } from "./ArticleList";
import { format, type Lang } from "@/app/i18n/translate";
import { articleDate, articlePath, coverOf, translationOf, type Article } from "@/app/utils/articles";
import { resolveBackendMediaUrl } from "@/app/utils/media";

type Body = React.ComponentProps<typeof RichTextRenderer>["data"];

/** One article, on one centred axis: heading, date, summary, cover photo, the text, then a few more articles */
export default function ArticleView({ article, lang, more }: { article: Article; lang: Lang; more: Article[] }) {
  const t = (key: string, values?: Record<string, string>) => format(key, values, lang);
  const cover = coverOf(article);
  const body = article.body && typeof article.body === "object" ? (article.body as Body) : null;
  const other = translationOf(article);
  return (
    <article>
      <header className="hos-gutter pt-8 md:pt-12 pb-8 md:pb-12">
        <p className="hs-label mb-6 text-center">
          <Link href={articlePath(lang)} className="hs-nav-link">
            {t("Journal")}
          </Link>
        </p>
        <div className="hs-main text-center">
          <h1 className="hs-display max-w-[22ch] mx-auto animate-rise" style={{ color: "var(--pen)" }}>
            {tidyBreaks(article.title)}
          </h1>
          <p className="hs-label mt-6 animate-rise flex flex-wrap justify-center gap-x-6 gap-y-2">
            <time dateTime={article.publishedAt}>{articleDate(article.publishedAt, lang)}</time>
            {/* The same article in the other language, written in that language */}
            {other && (
              <Link href={articlePath(other.lang, other.slug)} hrefLang={other.lang} lang={other.lang} className="hs-nav-link" style={{ color: "var(--pen)" }}>
                {other.lang === "vi" ? "Đọc bằng tiếng Việt" : "Read in English"}
              </Link>
            )}
          </p>
          {article.excerpt?.trim() && <p className="hs-lead mt-6 mx-auto max-w-[52ch] animate-rise">{article.excerpt}</p>}
        </div>
      </header>

      {cover && (
        <div className="hos-gutter">
          <div className="mx-auto max-w-[1120px]">
            <Tile
              src={resolveBackendMediaUrl(cover) || undefined}
              alt={cover.alt || article.title}
              aspect="16 / 9"
              priority
              reveal="load"
              sizes="(max-width: 1180px) 96vw, 1120px"
            />
          </div>
        </div>
      )}

      <div className="hos-gutter pt-8 md:pt-12">
        <div>
          {body && (
            <RichTextRenderer
              data={body}
              className="cms-text max-w-[62ch] mx-auto [&>*:first-child]:mt-0 [&_img]:my-8 [&_img]:h-auto [&_img]:w-full"
            />
          )}
        </div>
      </div>

      {more.length > 0 && (
        <section className="hs-shell pt-[var(--section)]" aria-labelledby="more-articles">
          <h2 id="more-articles" className="hs-label mb-8 lg:mb-0">
            <span className="hs-rail-sticky block">{t("More from the journal")}</span>
          </h2>
          <ul className="hs-main grid grid-cols-1 md:grid-cols-2 gap-x-[clamp(24px,3vw,48px)] gap-y-14">
            {more.map((other) => (
              <li key={other.id}>
                <ArticleEntry article={other} lang={lang} headingLevel="h3" />
              </li>
            ))}
          </ul>
        </section>
      )}
      <CTA />
    </article>
  );
}

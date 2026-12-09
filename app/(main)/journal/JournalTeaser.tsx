"use client";

import { tidyBreaks } from "@/app/utils/keepNames";
import Link from "next/link";
import { ArrowRight } from "../components/Icons";
import { useLang, useT } from "@/app/i18n/useT";
import { articleDate, articlePath, type Article } from "@/app/utils/articles";

/**
 * The three newest articles on the home page, in the page's language. Both languages arrive
 * from the server because the home page switches language in place without reloading.
 */
export default function JournalTeaser({ articles }: { articles: Record<"en" | "vi", Article[]> }) {
  const lang = useLang();
  const t = useT();
  const list = articles[lang].slice(0, 3);
  if (!list.length) return null;
  return (
    <section className="hs-shell pt-[var(--section)]" aria-labelledby="journal-teaser">
      <h2 id="journal-teaser" className="hs-label mb-8 lg:mb-0">
        <span className="hs-rail-sticky block">{t("From the journal")}</span>
      </h2>
      <div className="hs-main">
        <ul className="flex flex-col border-t" style={{ borderColor: "var(--line)" }} data-reveal-stagger>
          {list.map((a) => (
            <li key={a.id} className="border-b" style={{ borderColor: "var(--line)" }} data-reveal>
              <Link
                href={articlePath(lang, a.slug)}
                className="group grid grid-cols-1 md:grid-cols-[minmax(0,10rem)_minmax(0,1fr)] gap-x-8 gap-y-1 py-6"
              >
                <span className="hs-label pt-1">
                  <time dateTime={a.publishedAt}>{articleDate(a.publishedAt, lang)}</time>
                </span>
                <span>
                  <span className="hs-title block transition-colors duration-300 group-hover:text-[var(--pen)]">{tidyBreaks(a.title)}</span>
                  {a.excerpt?.trim() && <span className="hs-meta block mt-2 max-w-[60ch]">{a.excerpt}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href={articlePath(lang)} className="hs-btn hs-btn-sm mt-8">
          {t("All articles")} <ArrowRight />
        </Link>
      </div>
    </section>
  );
}

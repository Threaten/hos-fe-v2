import { format, type Lang } from "@/app/i18n/translate";
import { articleDate } from "@/app/utils/articles";
import type { TodaysBakes } from "@/app/utils/shopPaths";

/** The day's bakes as a plain list (name, price), under the day they came out of the oven */
export default function BakesList({ bakes, lang, compact = false }: { bakes: TodaysBakes; lang: Lang; compact?: boolean }) {
  const t = (key: string, values?: Record<string, string>) => format(key, values, lang);
  const heading = bakes.today ? t("Today's bakes") : t("Bakes of {date}", { date: articleDate(bakes.date, lang) });
  const list = (
    <ul className="flex flex-col border-t" style={{ borderColor: "var(--line)" }}>
      {bakes.items.map((it) => (
        <li key={it.key} className="flex items-baseline justify-between gap-6 py-3 border-b" style={{ borderColor: "var(--line)" }}>
          <span className={compact ? "" : "hs-title"}>{it.name}</span>
          {it.price && (
            <span className="hs-ui shrink-0" style={{ color: "var(--ink-soft)" }}>
              {it.price}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
  if (compact) return list;
  return (
    <section className="hs-shell pt-10 md:pt-16" aria-labelledby="shop-today">
      <h2 id="shop-today" className="hs-label mb-8 lg:mb-0">
        <span className="hs-rail-sticky block">{heading}</span>
      </h2>
      <div className="hs-main max-w-[40rem]" data-reveal>
        {list}
        <p className="hs-note mt-4">{t("While they last. Some bakes sell out early.")}</p>
      </div>
    </section>
  );
}

import Link from "next/link";
import type { RecolteProduct } from "../_lib/data";
import { saigonMonth, seasonLabel } from "../_lib/format";
import { dict } from "../_lib/dict";
import { href, type Lang } from "../_lib/i18n";

/**
 * The harvest calendar: one row per product, a mark in each month its fruit is picked. This
 * month is lit. Products picked all year (no months set) are left out.
 */
export default function SeasonCalendar({ products, lang }: { products: RecolteProduct[]; lang: Lang }) {
  const t = dict(lang);
  const MONTH_NAMES = t.months;
  const rows = products.filter((p) => (p.season ?? []).length > 0);
  if (!rows.length) return null;
  const now = saigonMonth();
  return (
    <div>
      <div className="rs-cal text-sm" role="table" aria-label={t.story.calAria}>
        <div role="row" className="contents">
          <span role="columnheader" className="rs-eyebrow">{t.story.calJar}</span>
          {MONTH_NAMES.map((m, i) => (
            <span role="columnheader" key={m} className={`justify-center text-[0.625rem] md:text-xs ${i + 1 === now ? "rs-cal__now font-semibold text-[var(--rs-jam)]" : "text-[var(--rs-ink-faint)]"}`}>
              {m}
            </span>
          ))}
        </div>
        {rows.map((p) => {
          const months = new Set((p.season ?? []).map(Number));
          return (
            <div role="row" className="contents" key={p.id}>
              <span role="rowheader" className="justify-between gap-4 md:pr-4">
                <Link href={href(lang, `/san-pham/${p.slug}`)} className="rs-display text-[1.0625rem] leading-tight hover:text-[var(--rs-jam)]">
                  {p.name}
                </Link>
                <span className="shrink-0 text-xs text-[var(--rs-ink-faint)] md:hidden">{seasonLabel(p.season, t)}</span>
              </span>
              {MONTH_NAMES.map((m, i) => {
                const on = months.has(i + 1);
                const prev = months.has(i === 0 ? 12 : i);
                const next = months.has(i === 11 ? 1 : i + 2);
                return (
                  <span role="cell" key={m} className={`justify-center ${i + 1 === now ? "rs-cal__now" : ""}`} aria-label={on ? t.story.calOn(m) : undefined}>
                    {on && (
                      <span
                        className="block h-3 w-full"
                        style={{
                          background: p.color || "var(--rs-jam)",
                          borderTopLeftRadius: prev && i !== 0 ? 0 : 999,
                          borderBottomLeftRadius: prev && i !== 0 ? 0 : 999,
                          borderTopRightRadius: next && i !== 11 ? 0 : 999,
                          borderBottomRightRadius: next && i !== 11 ? 0 : 999,
                        }}
                      />
                    )}
                  </span>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

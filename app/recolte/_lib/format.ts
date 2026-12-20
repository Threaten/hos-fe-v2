/** Shared by server and client components of the Bonne Saison site: no server code here */
import type { Dict } from "./dict";
import type { Lang } from "./i18n";

/** 145.000 ₫ (Vietnamese) or 145,000 ₫ (English) */
export const vnd = (n: number | null | undefined, lang: Lang = "vi") =>
  `${new Intl.NumberFormat(lang === "en" ? "en-US" : "vi-VN").format(Math.round(n ?? 0))} ₫`;

/** This month in Saigon, 1–12 */
export function saigonMonth(date = new Date()): number {
  return Number(new Intl.DateTimeFormat("en-US", { month: "numeric", timeZone: "Asia/Ho_Chi_Minh" }).format(date));
}

export const inSeason = (season: string[] | null | undefined, month = saigonMonth()) => (season ?? []).includes(String(month));

/** "1,2,3,12" → "Tháng 12 – 3" / "Dec – Mar" (wrapping over the new year) */
export function seasonLabel(season: string[] | null | undefined, t: Dict): string {
  const months = [...new Set((season ?? []).map(Number).filter((m) => m >= 1 && m <= 12))].sort((a, b) => a - b);
  if (!months.length || months.length === 12) return t.allYear;
  // find the start of a run: a month whose previous month is not in the list
  const set = new Set(months);
  const start = months.find((m) => !set.has(m === 1 ? 12 : m - 1)) ?? months[0];
  let end = start;
  while (set.has(end === 12 ? 1 : end + 1) && (end === 12 ? 1 : end + 1) !== start) end = end === 12 ? 1 : end + 1;
  const runLength = ((end - start + 12) % 12) + 1;
  if (runLength !== months.length) return months.map(t.monthShort).join(" · ");
  return start === end ? t.month(start) : t.monthRange(start, end);
}

/** "18/12/2026" or "18 Dec 2026" */
export const dateLabel = (iso: string | null | undefined, lang: Lang) =>
  iso ? new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "vi-VN", { day: "numeric", month: lang === "en" ? "short" : "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(iso)) : "";

/** Text colour that reads on a jam colour */
export function onColor(hex: string | null | undefined): string {
  const h = (hex ?? "#8e1f2f").replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return l > 0.55 ? "#2a1a14" : "#fbf7f0";
}

/** A signature as the CMS keeps it ("— Bếp Bonne Saison, …"), without the leading dash */
export const signed = (s: string) => s.replace(/^[\s—–-]+/, "");

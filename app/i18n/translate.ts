import dictionary from "./vi.json";

/**
 * The Vietnamese version of the site is the English site with every piece of text
 * looked up in `vi.json` ({ "English text": "Vietnamese text" }). The SEO agent keeps
 * the file complete (seo-agent/tools/i18n.mjs lists what is missing); text without a
 * translation stays in English. Keys may hold placeholders: "opens {time}" matches
 * "opens 16:00" and gives "mở cửa lúc {time}" with the value filled in.
 */
export type Lang = "en" | "vi";

const exact = new Map<string, string>();
/** Vietnamese → English, for switching back (e.g. the browser tab title) */
const reverse = new Map<string, string>();
/** Every key as written, placeholders included, for format() */
const templates = new Map<string, string>();
const patterns: Array<{ re: RegExp; names: string[]; to: string }> = [];

for (const [from, to] of Object.entries(dictionary as Record<string, string>)) {
  if (!to?.trim()) continue;
  templates.set(from, to);
  const names: string[] = [];
  if (/\{\w+\}/.test(from)) {
    const source = from
      .split(/(\{\w+\})/)
      .map((part) => {
        const m = part.match(/^\{(\w+)\}$/);
        if (m) {
          names.push(m[1]);
          // A value is a name, a time or a number, never part of a sentence: no ". " or ": " inside
          return "((?:(?![.:!?;] ).)+?)";
        }
        return part.replace(/[.*+?^$()|[\]\\{}]/g, "\\$&");
      })
      .join("");
    patterns.push({ re: new RegExp(`^${source}$`), names, to });
  } else {
    exact.set(normalize(from), to);
    reverse.set(normalize(to), from);
  }
}

function normalize(text: string) {
  return text.replace(/\r\n/g, "\n").trim();
}

function lookup(key: string): string | undefined {
  const hit = exact.get(key);
  if (hit) return hit;
  for (const p of patterns) {
    const m = key.match(p.re);
    if (m) return p.names.reduce((out, name, i) => out.replaceAll(`{${name}}`, m[i + 1]), p.to);
  }
  return undefined;
}

/** The Vietnamese for an English text, or the text itself when there is none.
 *  Spaces around the text are kept, so a rich text piece next to a link stays apart from it. */
export function translate(text: string, lang: Lang = "vi"): string {
  if (lang !== "vi" || !text?.trim()) return text;
  const hit = lookup(normalize(text));
  if (hit == null) return text;
  return text.match(/^\s*/)![0] + hit + text.match(/\s*$/)![0];
}

type RichNode = { type?: string; text?: string; children?: RichNode[]; [key: string]: unknown };
const isLink = (n: RichNode) => n.type === "link" || n.type === "autolink";

/**
 * A rich text paragraph with a link in it is split into pieces (text, link, text), so it is
 * looked up whole: its English key is the paragraph's text with each link's words in [brackets],
 * and the Vietnamese marks the link the same way:
 *   "See it all on the [Menu page]." → "Xem đầy đủ ở [trang Thực đơn]."
 * Returns the paragraph's new pieces, or null when there is no such entry.
 */
function translateParagraph(children: RichNode[]): RichNode[] | null {
  if (!children.some(isLink) || !children.every((c) => isLink(c) || c.type === "text" || c.type === "linebreak")) return null;
  const linkText = (n: RichNode) => (n.children ?? []).map((c) => c.text ?? "").join("");
  const key = children.map((c) => (isLink(c) ? `[${linkText(c)}]` : c.type === "linebreak" ? "\n" : c.text ?? "")).join("");
  const hit = lookup(normalize(key));
  const links = children.filter(isLink);
  const parts = hit?.split(/(\[[^\]]*\])/).filter((x) => x !== "");
  if (!parts || parts.filter((x) => x.startsWith("[")).length !== links.length) return null;
  const textNode = children.find((c) => c.type === "text") ?? { type: "text", format: 0, mode: "normal", style: "", detail: 0, version: 1 };
  let i = 0;
  return parts.map((part) => {
    if (!part.startsWith("[")) return { ...textNode, text: part };
    const link = links[i++];
    const first = link.children?.[0] ?? { type: "text", version: 1 };
    return { ...link, children: [{ ...first, text: part.slice(1, -1) }] };
  });
}

/** The English for a translated text (exact entries only), or the text itself */
export function untranslate(text: string): string {
  return reverse.get(normalize(text ?? "")) ?? text;
}

/** Text with placeholders filled in: format("opens {time}", { time: "16:00" }, "vi") */
export function format(key: string, values: Record<string, string> = {}, lang: Lang = "en"): string {
  const template = lang === "vi" ? templates.get(key) ?? key : key;
  return Object.entries(values).reduce((out, [k, v]) => out.replaceAll(`{${k}}`, v), template);
}

/** Text fields of a branch that people read; everything else (names, links, numbers) is left alone */
const SKIP = new Set(["id", "name", "domain", "slug", "url", "filename", "mainColor", "status", "openingHours", "weekendHours", "address", "phone", "email", "facebook", "instagram", "tiktok", "youtube", "threads", "createdAt", "updatedAt", "linkHref", "mimeType", "menuText",
  // rich text structure: only its "text" leaves are words
  "type", "format", "direction", "mode", "style", "textStyle", "tag", "listType", "rel", "target", "linkType"]);

/** A copy of a branch (or any CMS object) with every translatable string in Vietnamese */
export function translateDeep<T>(value: T, lang: Lang = "vi"): T {
  if (lang !== "vi" || value == null) return value;
  if (typeof value === "string") return translate(value, lang) as T;
  if (Array.isArray(value)) return value.map((v) => translateDeep(v, lang)) as T;
  if (typeof value === "object") {
    const node = value as RichNode;
    const whole = Array.isArray(node.children) ? translateParagraph(node.children) : null;
    if (whole) return { ...node, children: whole } as T;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = SKIP.has(k) ? v : translateDeep(v, lang);
    }
    return out as T;
  }
  return value;
}

/**
 * "/vi" (and "/tenant/<branch>/vi" in development) is the Vietnamese home page; the Vietnamese
 * pages (/vi/gioi-thieu, /vi/lien-he, /vi/hinh-anh, /vi/dat-ban, /vi/thuc-don: app/i18n/pages.ts), articles
 * (/vi/bai-viet and /vi/bai-viet/<slug>) and legal pages (/vi/chinh-sach-bao-mat,
 * /vi/dieu-khoan-su-dung) are Vietnamese pages too, as is the shop downstairs (/vi/<shop slug>, set in the CMS):
 * any one page under /vi.
 */
export function langFromPath(pathname?: string | null): Lang {
  return /(^|\/)vi(\/bai-viet\/[^/]+|\/[^/]+)?\/?$/.test(pathname ?? "")
    ? "vi"
    : "en";
}

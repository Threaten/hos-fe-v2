// Inline Markdown (**bold**, *italic*, [text](url), nested) → Lexical text and link nodes.
// Shared by md2lexical.mjs (new articles) and fixinline.mjs (repairs Markdown left as plain text in the CMS).
import { SITE_URL } from "./siteconf.mjs";

const OWN_HOST = SITE_URL ? new URL(SITE_URL).hostname.replace(/^www\./, "") : "";

export const base = { direction: "ltr", format: "", indent: 0, version: 1 };
export const text = (value, format = 0) => ({ type: "text", text: value, format, detail: 0, mode: "normal", style: "", version: 1 });

/** Inline Markdown → Lexical text and link nodes. Bold/italic may wrap a link, and a link's text may be bold: both are parsed. */
export function inline(source, format = 0) {
  const nodes = [];
  const pattern = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*(.+?)\*\*|\*([^*]+)\*/g;
  let last = 0;
  for (const match of source.matchAll(pattern)) {
    if (match.index > last) nodes.push(text(source.slice(last, match.index), format));
    if (match[1]) {
      nodes.push({
        ...base,
        type: "link",
        version: 3,
        fields: { linkType: "custom", url: match[2], newTab: /^https?:\/\//.test(match[2]) && !(OWN_HOST && match[2].includes(OWN_HOST)) },
        children: inline(match[1], format),
      });
    } else if (match[3]) nodes.push(...inline(match[3], format | 1));
    else if (match[4]) nodes.push(...inline(match[4], format | 2));
    last = match.index + match[0].length;
  }
  if (last < source.length) nodes.push(text(source.slice(last), format));
  return nodes;
}


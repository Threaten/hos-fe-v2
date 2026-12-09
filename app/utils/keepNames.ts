/** Names never split across lines ("HOUSE / OF SENSES", "about red / bistro"): their spaces become non-breaking */
export const keepNames = (text: string) =>
  text.replace(/House of Senses|(?<!\p{L})\p{L}+ bistro(?!\p{L})/giu, (m) => m.replace(/ /g, " "));

/**
 * Line breaks only where a reader expects them: names stay whole, a hyphenated word or a range
 * ("slow-cooked", "11-Fruit", "18–19") never breaks at its dash, and a one-letter word ("a")
 * moves down with the word after it ("book / a table", not "book a / table").
 * A word joiner (invisible, not copied as a space) holds the dash to the next letter.
 */
export const tidyBreaks = (text: string) =>
  keepNames(text)
    .replace(/([\p{L}\p{N}])([-–])(?=[\p{L}\p{N}])/gu, "$1$2⁠")
    .replace(/(^|\s)([aAI]) (?=\S)/g, "$1$2 ");

/** A copy of CMS rich text with tidyBreaks applied to every piece of text it shows */
export function tidyRichText<T>(value: T): T {
  if (Array.isArray(value)) return value.map(tidyRichText) as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = k === "text" && typeof v === "string" ? tidyBreaks(v) : tidyRichText(v);
    }
    return out as T;
  }
  return value;
}

import React from "react";
import { tidyRichText } from "@/app/utils/keepNames";
import { RichText } from "@payloadcms/richtext-lexical/react";
import type { SerializedEditorState } from "@payloadcms/richtext-lexical/lexical";
import { coloredText } from "./textColors";

/**
 * A longer text from the CMS: rich text now, plain text in older data (and in the default
 * copy). Paragraphs get the class given, so a rich text and a plain one look the same.
 */
export type CmsRichText = SerializedEditorState | string | null | undefined;

type Node = { type?: string; text?: string; children?: Node[] };

/** The words, with a line break between paragraphs: for search data and "is it empty?" */
export function plainText(value: CmsRichText): string {
  if (!value) return "";
  if (typeof value === "string") return value;
  const walk = (node?: Node): string =>
    !node ? "" : (node.type === "linebreak" ? "\n" : node.text ?? "") + (node.children ?? []).map(walk).join(node.type === "root" ? "\n" : "");
  return walk(value.root as Node).trim();
}

export const hasText = (value: CmsRichText) => Boolean(plainText(value).trim());

type LinkFields = { url?: string | null; page?: string | null; newTab?: boolean | null };

/** Links in CMS rich text: a page of the site picked from the list, or a typed address */
export function linkHref(fields: LinkFields | undefined): string {
  // The picked page wins: an address left at the editor's default "https://" goes nowhere
  const url = fields?.url?.trim();
  return fields?.page || (url && url !== "https://" ? url : "#");
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const linkConverter = ({ node, nodesToJSX }: any) => {
  const fields = node.fields as LinkFields | undefined;
  return (
    <a href={linkHref(fields)} {...(fields?.newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      {nodesToJSX({ nodes: node.children })}
    </a>
  );
};

const align = (format: unknown): React.CSSProperties | undefined =>
  format === "center" || format === "right" || format === "justify" ? { textAlign: format } : undefined;

export default function CmsText({
  value,
  className = "",
  paragraphClassName = "",
}: {
  value: CmsRichText;
  className?: string;
  /** Classes for every paragraph, e.g. "hs-lead mt-3 first:mt-0" */
  paragraphClassName?: string;
}) {
  if (!hasText(value)) return null;
  if (typeof value === "string") {
    const paragraphs = value
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);
    return (
      <div className={className}>
        {paragraphs.map((p, i) => (
          <p key={i} className={`whitespace-pre-line ${paragraphClassName}`}>
            {p}
          </p>
        ))}
      </div>
    );
  }
  return (
    <div className={`cms-text ${className}`}>
      <RichText
        data={tidyRichText(value as SerializedEditorState)}
        disableContainer
        converters={({ defaultConverters }) => ({
          ...defaultConverters,
          text: coloredText(defaultConverters.text),
          link: linkConverter,
          // Paragraphs and lists take the page's text style; alignment chosen in the editor is kept
          paragraph: ({ node, nodesToJSX }) => (
            <p className={paragraphClassName} style={align(node.format)}>
              {nodesToJSX({ nodes: node.children })}
            </p>
          ),
          list: ({ node, nodesToJSX }) => {
            const List = node.tag === "ol" ? "ol" : "ul";
            return <List className={paragraphClassName}>{nodesToJSX({ nodes: node.children })}</List>;
          },
        })}
      />
    </div>
  );
}

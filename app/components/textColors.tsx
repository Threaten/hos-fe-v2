import React from "react";

/**
 * Text colour chosen in the CMS editor (be src/fields/textColors.ts), stored as the text's style:
 * "color: #1f4f8f", or "color: var(--text-brand, #7a0000)" for the branch colour (--text-brand is
 * set in globals.css). Only these two shapes are drawn: anything else pasted in is ignored.
 */
const COLOR = /(?:^|;)\s*color:\s*(#[0-9a-f]{3,8}|var\(--text-brand,\s*#[0-9a-f]{3,8}\))\s*(?:;|$)/i;

export const textColor = (style: unknown): string | undefined => {
  const color = typeof style === "string" ? style.match(COLOR)?.[1] : undefined;
  // The brand colour is drawn with the site's own variable (the build may drop an unused --text-brand)
  return color?.startsWith("var(") ? "var(--pen)" : color;
};

/** The default text converter, with the colour chosen in the editor around it */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const coloredText = (base: any) => (args: any) => {
  const out = typeof base === "function" ? base(args) : args.node.text;
  const color = textColor(args.node?.style);
  return color ? <span style={{ color }}>{out}</span> : out;
};

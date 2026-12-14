import React from "react";

/**
 * Text colours picked in the CMS editor (be src/fields/textColors.ts: keep the keys in step).
 * The CMS stores only the key; "brand" follows the branch colour.
 */
const TEXT_COLORS: Record<string, string> = {
  brand: "var(--pen)",
  ink: "var(--ink)",
  grey: "var(--ink-soft)",
  red: "#b42318",
  green: "#2f6b3a",
  blue: "#1f4f8f",
  gold: "#9a6700",
};

/** The default text converter, with the colour chosen in the editor around it */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const coloredText = (base: any) => (args: any) => {
  const out = typeof base === "function" ? base(args) : args.node.text;
  const color = TEXT_COLORS[args.node?.$?.color as string];
  return color ? <span style={{ color }}>{out}</span> : out;
};

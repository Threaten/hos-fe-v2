"use client";

import { Fragment } from "react";
import { useT } from "@/app/i18n/useT";

/**
 * An address in the page's language that breaks only after a comma
 * ("146/6E Võ Thị Sáu, / phường Xuân Hòa, TP.HCM"), never inside a street or ward name.
 */
export default function AddressText({ text }: { text: string }) {
  const t = useT();
  const parts = t(text).split(/,\s*/);
  return (
    <>
      {parts.map((part, i) => (
        <Fragment key={i}>
          <span className="whitespace-nowrap">
            {part}
            {i < parts.length - 1 && ","}
          </span>
          {i < parts.length - 1 && " "}
        </Fragment>
      ))}
    </>
  );
}

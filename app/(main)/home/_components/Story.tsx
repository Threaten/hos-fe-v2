"use client";
import CmsText, { hasText } from "@/app/components/CmsText";

import React from "react";
import Link from "next/link";
import type { Tenant } from "@/api/queries";
import { ArrowRight } from "../../components/Icons";
import { useT, useLang, useTranslated } from "@/app/i18n/useT";
import { pagePath } from "@/app/i18n/pages";


/** The branch in a few sentences: a statement, then a quieter note beside it */
export default function Story({ tenant: source }: { tenant?: Tenant | null }) {
  const tenant = useTranslated(source);
  const t = useT();
  const lang = useLang();
  const statement =
    tenant?.shortAboutTitle || t("More than a restaurant: a space to reconnect, unwind, and stay awhile.");
  // Skip the paragraph when the CMS repeats the hero copy
  const statementText =
    tenant?.shortAboutText && tenant.shortAboutText !== tenant.heroDescription ? tenant.shortAboutText : null;
  const noteTitle = tenant?.galleryTitle || t("It's always more than good food");
  const noteText =
    (hasText(tenant?.galleryText) ? tenant?.galleryText : null) ||
    t("Meals unfold slowly here and conversations linger a little longer. Good food is only part of it; the rest lives in the room, the people around the table, and the moments between courses.");

  return (
    <section className="hs-shell pt-[var(--section)]" aria-labelledby="story-heading">
      <h2 id="story-heading" className="hs-label mb-6 lg:mb-0 text-center lg:text-left">
        {t("The house")}
      </h2>
      <div className="hs-main">
        <p className="hs-display max-w-[20ch] mx-auto lg:mx-0 text-center lg:text-left" style={{ color: "var(--ink)" }} data-reveal>
          {statement}
        </p>

        <div className="mt-10 md:mt-14 grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-8 border-t pt-6" style={{ borderColor: "var(--line)" }}>
          {statementText && (
            <p className="hs-lead" data-reveal>
              {statementText}
            </p>
          )}
          <div className={statementText ? "" : "md:col-start-2"} data-reveal style={{ ["--reveal-delay" as string]: "0.08s" }}>
            <h3 className="hs-title mb-4" style={{ color: "var(--pen)" }}>
              {noteTitle}
            </h3>
            <CmsText value={noteText} paragraphClassName="hs-lead mt-3 first:mt-0" />
            <div className="flex flex-wrap gap-2.5 mt-7">
              <Link href={pagePath("about", lang)} className="hs-btn hs-btn-sm">
                {t("Read our story")} <ArrowRight />
              </Link>
              <Link href={pagePath("menu", lang)} className="hs-btn hs-btn-sm">
                {t("Explore the menu")} <ArrowRight />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

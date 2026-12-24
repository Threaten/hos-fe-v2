"use client";

import AddressText from "@/app/(main)/components/AddressText";
import React from "react";
import type { Tenant } from "@/api/queries";
import OpeningStatus from "@/app/components/OpeningStatus";
import { mapsUrl } from "@/app/utils/maps";
import SocialIcons from "./SocialIcons";
import { useT } from "@/app/i18n/useT";

/** Details beside a form: where, when, and how to reach a branch */
export default function VisitNotes({
  tenant,
  intro,
}: {
  tenant?: Tenant | null;
  intro?: React.ReactNode;
}) {
  const t = useT();
  return (
    <div className="flex flex-col gap-10">
      {intro}
      {tenant && (
        <dl className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-x-10 gap-y-7 text-[1.125rem] leading-snug border-t pt-8" style={{ borderColor: "var(--line)" }}>
          <div className="sm:col-span-2 xl:col-span-1">
            <dt className="hs-label mb-2">{t("Find us")}</dt>
            <dd>
              <span className="hs-title block mb-1.5" style={{ color: "var(--pen)" }}>
                {tenant.name.toLowerCase()}
              </span>
              {tenant.address && (
                <a href={mapsUrl(tenant)} target="_blank" rel="noopener noreferrer" className="hs-link" style={{ color: "var(--ink)" }}>
                  <AddressText text={tenant.address} />
                </a>
              )}
            </dd>
          </div>
          {(tenant.openingHours || tenant.status) && (
            <div>
              <dt className="hs-label mb-2">{t("Open")}</dt>
              <dd style={{ color: "var(--ink)" }}>
                <OpeningStatus branch={tenant} showHours />
              </dd>
            </div>
          )}
          {tenant.phone && (
            <div>
              <dt className="hs-label mb-2">{t("Call")}</dt>
              <dd>
                <a href={`tel:${tenant.phone.replace(/\s+/g, "")}`} className="hs-link">
                  {tenant.phone}
                </a>
              </dd>
            </div>
          )}
          {tenant.email && (
            <div>
              <dt className="hs-label mb-2">{t("Write")}</dt>
              <dd>
                <a href={`mailto:${tenant.email}`} className="hs-link [overflow-wrap:anywhere]">
                  {tenant.email}
                </a>
              </dd>
            </div>
          )}
          <div>
            <dt className="hs-label mb-2.5">{t("Follow")}</dt>
            <dd style={{ color: "var(--ink)" }}>
              <SocialIcons tenant={tenant} />
            </dd>
          </div>
        </dl>
      )}
    </div>
  );
}

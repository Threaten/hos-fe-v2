"use client";

import AddressText from "@/app/(main)/components/AddressText";
import React from "react";
import Link from "next/link";
import type { Tenant } from "@/api/queries";
import OpeningStatus from "@/app/components/OpeningStatus";
import { ArrowRight } from "../../components/Icons";
import ReservationLink from "../../components/ReservationLink";
import { mapsUrl } from "@/app/utils/maps";
import { useLang, useT, useTranslated } from "@/app/i18n/useT";
import { pagePath } from "@/app/i18n/pages";
import { keepNames } from "@/app/utils/keepNames";


interface HeroProps {
  tenant?: Tenant | null;
}

/** Big headline in the branch colour, with the practical details beside it */
const Hero: React.FC<HeroProps> = ({ tenant: source }) => {
  const tenant = useTranslated(source);
  // The CMS writes titles like "Red_Bistro"; the underscore is a line break
  const title = (tenant?.heroTitle || tenant?.name || "House of Senses").toLowerCase();
  const lines = title.split(/_+/).map((p) => p.trim()).filter(Boolean);
  const name = tenant?.name ?? "House of Senses";
  const description = tenant?.heroDescription;
  const t = useT();
  const lang = useLang();

  return (
    <section className="hs-shell pt-8 md:pt-12 pb-10 md:pb-16" aria-label={name}>
      <div className="hs-main grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(0,300px)] gap-x-10 gap-y-8 items-start">
        <h1 className="hs-hero animate-rise text-center lg:text-left">
          {lines.map((line, i) => (
            <span key={`${line}-${i}`} className="block">
              {line}
              {i < lines.length - 1 && <span className="sr-only"> </span>}
            </span>
          ))}
        </h1>

        <div className="xl:pt-3 text-center lg:text-left mx-auto lg:mx-0 max-w-[34ch] animate-rise" style={{ color: "var(--pen)" }}>
          {tenant?.heroSubtitle && <p className="hs-ui mb-4">{keepNames(tenant.heroSubtitle)}</p>}
          {description && <p className="text-[1.1875rem] leading-[1.25] tracking-[-0.015em]">{description}</p>}
          {tenant && (
            <div className="text-[1.1875rem] leading-[1.25] tracking-[-0.015em] mt-4">
              {/* Its own line, with the line's height kept while the status loads, so nothing below moves */}
              <p className="min-h-[1.25em]">
                <OpeningStatus branch={tenant} showDetail className="justify-center lg:justify-start" />
              </p>
              {tenant.address && (
                <p className="mt-1 [text-wrap:balance]">
                  <a href={mapsUrl(tenant)} target="_blank" rel="noopener noreferrer" className="hs-link">
                    <AddressText text={tenant.address} />
                  </a>
                </p>
              )}
            </div>
          )}
          <div className="flex flex-wrap justify-center lg:justify-start gap-2.5 mt-7">
            <ReservationLink className="hs-btn hs-btn-solid hs-btn-sm">
              {t("Book a table")} <ArrowRight />
            </ReservationLink>
            <Link href={pagePath("menu", lang)} className="hs-btn hs-btn-sm">
              {t("The menu")} <ArrowRight />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;

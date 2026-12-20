"use client";

import AddressText from "@/app/(main)/components/AddressText";
import React, { useState } from "react";
import Link from "next/link";
import OpeningStatus, { OpeningHoursLines } from "@/app/components/OpeningStatus";
import { hoursSchedule } from "@/app/utils/openingStatus";
import { useTenant } from "@/app/contexts/TenantContext";
import { mapsEmbedUrl, mapsUrl } from "@/app/utils/maps";
import SocialIcons from "./SocialIcons";
import { BranchEntry, RECOLTE_COLOR, RECOLTE_NAME, RecolteEntry, useBranches } from "./BranchSwitcher";
import { ArrowRight } from "./Icons";
import ReservationLink from "./ReservationLink";
import { useLang, useT } from "@/app/i18n/useT";
import { keepNames } from "@/app/utils/keepNames";
import { articlePath } from "@/app/utils/articles";
import { pagePath } from "@/app/i18n/pages";
import { SHOP_COLOR, endSentence, shopHours, shopOf, shopPath } from "@/app/utils/shopPaths";
import { legalPath, type LegalKind } from "@/app/utils/privacy";
import { usePrivacyLinks } from "@/app/contexts/PrivacyContext";
import { useShopPage } from "../shop/useShopPage";
import { displayName } from "@/app/utils/tenantServer";
import { resolveBackendMediaUrl } from "@/app/utils/media";
import type { Tenant } from "@/api/queries";


/** Wordmark, map and contacts for this branch, then every other home */
const Footer: React.FC = () => {
  const tenants = useBranches();
  const [expanded, setExpanded] = useState(false);
  const { tenant } = useTenant();
  const name = (tenant?.name ?? "House of Senses").toLowerCase();
  const t = useT();
  const lang = useLang();
  const legal = usePrivacyLinks();
  const shop = shopOf(tenant);
  // On the shop's own page the footer is the shop's: its logo, what it is, its hours and accounts
  const onShop = useShopPage();
  const shopLogo = onShop ? resolveBackendMediaUrl(onShop.logo) : "";
  const shopKind = onShop ? (lang === "vi" ? onShop.kindVi : onShop.kind) || t("The bakery downstairs") : "";
  const openHours = shopHours(onShop, lang);
  const shopSocials = onShop ? ({ name: onShop.name, instagram: onShop.instagram, threads: onShop.threads } as Tenant) : null;
  // The privacy policy and terms of use, in the page's language when written in it
  const legalLinks = (["privacy", "terms"] as LegalKind[]).flatMap((kind) => {
    const inLang = legal[kind][lang] ? lang : legal[kind].en ? "en" : null;
    return inLang ? [{ kind, href: legalPath(kind, inLang), title: legal[kind][inLang]!.title }] : [];
  });
  const company = legal.company;

  return (
    <footer className="relative mt-[var(--section)] pb-8 overflow-x-clip">
      {/* Wordmark */}
      <div className="hs-shell" data-reveal>
        <div className="hs-main grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(0,300px)] gap-x-10 gap-y-4 items-start">
          <Link
            href={onShop ? shopPath(onShop, lang) : pagePath("home", lang)}
            className="hs-hero block text-center lg:text-left [overflow-wrap:anywhere] transition-opacity duration-300 hover:opacity-80"
          >
            {shopLogo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={shopLogo} alt={onShop!.name} className="inline-block h-auto w-[min(100%,40rem)] brightness-0" />
            ) : onShop ? (
              onShop.name.toLowerCase()
            ) : (
              name
            )}
          </Link>
          {onShop && tenant ? (
            <p className="text-[1.1875rem] leading-[1.25] tracking-[-0.015em] text-center lg:text-left xl:pt-4" style={{ color: "var(--pen)" }}>
              {t("{kind} at {name}", { kind: shopKind, name: displayName(tenant.name) })}
            </p>
          ) : tenant?.heroSubtitle && (
            <p className="text-[1.1875rem] leading-[1.25] tracking-[-0.015em] text-center lg:text-left xl:pt-4" style={{ color: "var(--pen)" }}>
              {keepNames(tenant.heroSubtitle)}
            </p>
          )}
        </div>
      </div>

      {/* Map + contacts */}
      {tenant && (
        <section className="hs-shell mt-10 md:mt-14" aria-labelledby="footer-contacts">
          <div className="hs-main grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(0,300px)] gap-x-10 gap-y-10 items-start">
            {(tenant.address || tenant.location) && (
              <div className="relative w-full aspect-[8/5] overflow-hidden" style={{ background: "var(--paper-2)" }} data-reveal>
                <iframe
                  title={t("Map to {name}", { name: tenant.name })}
                  src={mapsEmbedUrl(tenant)}
                  className="absolute inset-0 w-full h-full border-0 grayscale-[0.35]"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            )}

            <div className="text-center lg:text-left" data-reveal style={{ ["--reveal-delay" as string]: "0.08s" }}>
              <h2 id="footer-contacts" className="hs-display mb-6" style={{ color: "var(--ink)" }}>
                {t("contacts")}
              </h2>
              <div className="text-[1.1875rem] leading-[1.25] tracking-[-0.015em]" style={{ color: "var(--ink)" }}>
                {/* Status and address each on a line of their own; the status line keeps its height while it loads, so nothing moves.
                    With different weekend hours, the hours get their own two lines below */}
                {onShop ? (
                  openHours && <p>{endSentence(t("Open {hours}", { hours: openHours }))}</p>
                ) : (
                  <p className="min-h-[1.25em]">
                    <OpeningStatus branch={tenant} showHours={hoursSchedule(tenant).length < 2} className="justify-center lg:justify-start" />
                  </p>
                )}
                {tenant.address && (
                  <p className="mt-1 [text-wrap:balance]">
                    <a href={mapsUrl(tenant)} target="_blank" rel="noopener noreferrer" className="hs-link">
                      <AddressText text={tenant.address} />
                    </a>
                  </p>
                )}
              </div>
              {!onShop && hoursSchedule(tenant).length > 1 && (
                <OpeningHoursLines
                  branch={tenant}
                  className="mt-3 justify-center lg:justify-start text-[1rem]"
                />
              )}
              <SocialIcons tenant={shopSocials ?? tenant} className="mt-6 justify-center lg:justify-start" iconClassName="w-[18px] h-[18px]" />
              {!onShop && (
              <ul className="hs-ui mt-7 flex flex-col items-center lg:items-start gap-2.5 text-[1rem]">
                {tenant.phone && (
                  <li>
                    <a href={`tel:${tenant.phone.replace(/\s+/g, "")}`} className="hs-link">
                      {tenant.phone}
                    </a>
                  </li>
                )}
                {tenant.email && (
                  <li>
                    <a href={`mailto:${tenant.email}`} className="hs-link break-all">
                      {tenant.email}
                    </a>
                  </li>
                )}
              </ul>
              )}
              {onShop ? (
                <p className="mt-9 flex flex-wrap justify-center lg:justify-start gap-x-6 gap-y-2">
                  <Link href={pagePath("home", lang)} className="hs-ui hs-nav-link text-[1rem]" style={{ color: "var(--pen)" }}>
                    {displayName(tenant.name)}
                  </Link>
                </p>
              ) : (
              <p className="mt-9 flex flex-wrap justify-center lg:justify-start gap-x-6 gap-y-2">
                <Link href={pagePath("menu", lang)} className="hs-ui hs-nav-link text-[1rem]" style={{ color: "var(--pen)" }}>
                  {t("Menu")}
                </Link>
                <Link href={articlePath(lang)} className="hs-ui hs-nav-link text-[1rem]" style={{ color: "var(--pen)" }}>
                  {t("Journal")}
                </Link>
                {shop && (
                  <Link href={shopPath(shop, lang)} className="hs-ui hs-nav-link text-[1rem]" style={{ color: "var(--pen)" }}>
                    {shop.name}
                  </Link>
                )}
                <ReservationLink className="hs-ui hs-nav-link text-[1rem] inline-flex items-center gap-1.5" style={{ color: "var(--pen)" }}>
                  {t("Book a table")} <ArrowRight className="w-3 h-3" />
                </ReservationLink>
              </p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Every home, folded away until asked for */}
      {tenants.length > 0 && (
        <section className="hs-shell mt-12 md:mt-16" aria-labelledby="footer-locations">
          <h2 id="footer-locations" className="sr-only">
            {t("Our homes")}
          </h2>
          <div className="lg:col-span-2">
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
              aria-controls="footer-locations-list"
              className="group w-full grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,3.75fr)] gap-x-[var(--gutter)] gap-y-3 items-baseline py-5 border-y text-center lg:text-left"
              style={{ borderColor: "var(--line)" }}
            >
              <span className="hs-label">
                {t("Our homes")}<span className="hs-count">{tenants.length + 1}</span>
              </span>
              <span className="flex flex-wrap items-baseline justify-center lg:justify-between gap-x-6 gap-y-2">
                <span className="text-[1.5rem] md:text-[1.75rem] leading-tight tracking-[-0.03em]">
                  {/* Lines break only between names (and around the "x"), never inside one */}
                  {tenants.map((t, i) => {
                    // Bonne Saison follows the branches, so every branch name takes a comma
                    const comma = <span style={{ color: "var(--ink-faint)" }}>,</span>;
                    const shop = shopOf(t);
                    return (
                      <React.Fragment key={t.id}>
                        {i > 0 && " "}
                        <span style={{ color: t.mainColor || "var(--pen)" }}>
                          <span className="whitespace-nowrap">
                            {t.name.toLowerCase()}
                            {!shop && comma}
                          </span>
                          {shop && (
                            <>
                              <span style={{ color: "var(--ink-faint)" }}> x </span>
                              <span className="whitespace-nowrap" style={{ color: SHOP_COLOR }}>
                                {shop.name.replace(/^the\s+/i, "").toLowerCase()}
                                {comma}
                              </span>
                            </>
                          )}
                        </span>
                      </React.Fragment>
                    );
                  })}{" "}
                  <span className="whitespace-nowrap" style={{ color: RECOLTE_COLOR }}>{RECOLTE_NAME}</span>
                </span>
                <span className="hs-ui inline-flex items-center gap-2 group-hover:opacity-60 transition-opacity duration-300" style={{ color: "var(--pen)" }}>
                  {expanded ? t("Fold away") : t("Show all")}
                  <svg
                    width="10"
                    height="6"
                    viewBox="0 0 20 12"
                    className="transition-transform duration-500"
                    style={{ transform: expanded ? "rotate(180deg)" : "none", transitionTimingFunction: "var(--ease-out)" }}
                    aria-hidden="true"
                  >
                    <path d="M3 3l7 6 7-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </span>
            </button>
            <div
              id="footer-locations-list"
              className="grid transition-[grid-template-rows,opacity] duration-700"
              style={{
                gridTemplateRows: expanded ? "1fr" : "0fr",
                opacity: expanded ? 1 : 0,
                transitionTimingFunction: "var(--ease-out)",
              }}
              inert={!expanded}
            >
              <div className="overflow-hidden">
                <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,3.75fr)] gap-x-[var(--gutter)]">
                  <ul className="lg:col-start-2 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-10 gap-y-0 py-10">
                    {tenants.map((t) => (
                      <li key={t.id} className="grid grid-rows-subgrid row-span-6 content-start pb-10 last:pb-0 sm:pb-10">
                        <BranchEntry tenant={t} isCurrent={tenant?.id === t.id} socials />
                      </li>
                    ))}
                    <li className="grid grid-rows-subgrid row-span-6 content-start pb-10 last:pb-0 sm:pb-10">
                      <RecolteEntry />
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Fine print: one line on wide screens (copyright linking to houseofsenses.vn, legal pages, houseofsenses.vn and the city);
          the legal pages drop to their own line where the row gets too narrow */}
      <div
        className="hos-gutter mt-10 flex flex-col items-center gap-y-2 sm:grid sm:grid-cols-[auto_minmax(0,1fr)] sm:items-baseline xl:grid-cols-[auto_minmax(0,1fr)_auto] gap-x-10 text-center sm:text-left text-[1.125rem] tracking-[-0.01em]"
        style={{ color: "var(--ink-faint)" }}
      >
        <p className="whitespace-nowrap sm:col-start-1 sm:row-start-1">
          <a href="https://houseofsenses.vn" className="hover:opacity-60 transition-opacity duration-300">
            &copy; {new Date().getFullYear()} House of Senses
          </a>
        </p>
        {legalLinks.length > 0 && (
          <nav
            aria-label={t("Legal")}
            className="flex flex-wrap justify-center sm:justify-start xl:justify-center gap-x-6 gap-y-1 sm:col-span-2 sm:row-start-2 xl:col-span-1 xl:col-start-2 xl:row-start-1"
          >
            {legalLinks.map((link) => (
              <Link key={link.kind} href={link.href} className="whitespace-nowrap hover:opacity-60 transition-opacity duration-300">
                {link.title}
              </Link>
            ))}
          </nav>
        )}
        <div className="flex flex-wrap items-baseline gap-x-5 justify-center sm:justify-end sm:col-start-2 sm:row-start-1 xl:col-start-3">
          <a href="https://houseofsenses.vn" className="hover:opacity-60 transition-opacity duration-300">
            houseofsenses.vn
          </a>
          <span>Saigon</span>
        </div>
      </div>
      {/* The company behind the sites, as registered (CMS: Legal pages → Company) */}
      {company && (
        <p className="hos-gutter mt-3 text-center sm:text-left text-[0.9375rem] leading-relaxed" style={{ color: "var(--ink-faint)" }}>
          {[
            company.legalName,
            company.taxCode && `${t("Tax code")} ${company.taxCode}`,
            company.address,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      )}
    </footer>
  );
};

export default Footer;

"use client";

import AddressText from "@/app/(main)/components/AddressText";
import { useEffect, useRef, useState } from "react";
import OpeningStatus from "@/app/components/OpeningStatus";
import { fetchTenants, type Tenant } from "@/api/queries";
import { getTenantUrl } from "@/app/utils/domain";
import SocialIcons from "./SocialIcons";
import { buildSocials } from "./InstagramEmbed";
import { useTenant } from "@/app/contexts/TenantContext";
import { useLang, useT } from "@/app/i18n/useT";
import { SHOP_COLOR, endSentence, shopHours, shopOf, shopPath } from "@/app/utils/shopPaths";


/** Bonne Saison, the House of Senses jam, sauce and syrup shop: a site of its own, not a branch */
export const RECOLTE_NAME = "bonne saison";
export const RECOLTE_COLOR = "#6e090d";
/** Its site on this host (bonnesaison.localhost:3001 in development); English under /en */
export const recolteUrl = (lang: string) => `${getTenantUrl("bonnesaison")}${lang === "en" ? "/en" : "/"}`;

/** Bonne Saison in a list of branches, laid out like a BranchEntry (same subgrid rows) */
export function RecolteEntry() {
  const t = useT();
  const lang = useLang();
  const url = recolteUrl(lang);
  return (
    <div className="grid grid-rows-subgrid row-span-6 content-start">
      <span className="mb-2">
        <a href={url} className="hs-title whitespace-nowrap hover:opacity-70 transition-opacity duration-300" style={{ color: RECOLTE_COLOR }}>
          {RECOLTE_NAME}
        </a>
      </span>
      <a href={url} className="grid grid-rows-subgrid row-span-3 content-start hover:opacity-70 transition-opacity duration-300">
        <span className="hs-ui block mb-1.5" style={{ color: "var(--ink-soft)" }}>
          {t("Seasonal jams, sauces and syrups")}
        </span>
        <span className="block text-[1rem] leading-snug" style={{ color: "var(--ink)" }}>
          {t("Online shop, delivered across Vietnam; pick up at Red Bistro")}
        </span>
        <span className="hs-ui block mt-2" style={{ color: RECOLTE_COLOR }}>
          {t("Visit the shop")} →
        </span>
      </a>
    </div>
  );
}

/** Shared list of branches, fetched once per page */
export function useBranches() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  useEffect(() => {
    fetchTenants().then(setTenants);
  }, []);
  return tenants;
}

/**
 * One branch: name in its own colour (with its shop downstairs, "red bistro x butter club"), hours, address,
 * phone, then the shop's own hours. Uses five subgrid rows so each field lines up with the same field of the
 * neighbouring branches; the parent <li> must be a subgrid spanning >= 5 rows.
 */
export function BranchEntry({ tenant, isCurrent, socials = false }: { tenant: Tenant; isCurrent: boolean; socials?: boolean }) {
  const t = useT();
  const lang = useLang();
  const shop = shopOf(tenant);
  const home = getTenantUrl(tenant.domain);
  const color = tenant.mainColor || "var(--pen)";
  const bakeryHours = shopHours(shop, lang);
  const shopName = shop ? shop.name.replace(/^the\s+/i, "").toLowerCase() : "";
  // The shop's own accounts, under its line
  const shopAccounts = shop ? ({ name: shop.name, instagram: shop.instagram, threads: shop.threads } as Tenant) : null;
  const shopHasAccounts = socials && !!shopAccounts && buildSocials(shopAccounts).length > 0;
  return (
    <div className={`grid grid-rows-subgrid ${socials ? "row-span-6" : "row-span-5"} content-start`} aria-current={isCurrent ? "true" : undefined}>
      <span className="flex flex-wrap items-baseline gap-x-3 mb-2">
        <span className="hs-title" style={{ color }}>
          <a href={home} className="whitespace-nowrap hover:opacity-70 transition-opacity duration-300">
            {tenant.name.toLowerCase()}
          </a>
          {shop && (
            <>
              <span style={{ color: "var(--ink-faint)" }}> x </span>
              <a href={`${home}${shopPath(shop, lang)}`} className="whitespace-nowrap hover:opacity-70 transition-opacity duration-300" style={{ color: SHOP_COLOR }}>
                {shopName}
              </a>
            </>
          )}
        </span>
        {isCurrent && <span className="hs-label">{t("you are here")}</span>}
      </span>
      <a href={home} className="grid grid-rows-subgrid row-span-3 content-start hover:opacity-70 transition-opacity duration-300">
        <span className="hs-ui block mb-1.5" style={{ color: "var(--ink-soft)" }}>
          <OpeningStatus branch={tenant} showHours />
        </span>
        <span className="block text-[1rem] leading-snug" style={{ color: "var(--ink)" }}>
          {tenant.address && <AddressText text={tenant.address} />}
        </span>
        <span className="block text-[1rem]" style={{ color: "var(--ink-soft)" }}>
          {tenant.phone}
        </span>
      </a>
      {socials && <SocialIcons tenant={tenant} className="mt-4 self-start" iconClassName="w-4 h-4" />}
      {shop && (bakeryHours || shopHasAccounts) ? (
        <div className="mt-5 self-start">
          {/* The shop's name as big as the branch's, on its own line; its hours under it */}
          <a href={`${home}${shopPath(shop, lang)}`} className="block hover:opacity-70 transition-opacity duration-300">
            <span className="hs-title block whitespace-nowrap" style={{ color: SHOP_COLOR }}>{shopName}</span>
            {bakeryHours && (
              <span className="block mt-1.5 text-[1rem] leading-snug" style={{ color: "var(--ink-soft)" }}>
                {endSentence(t("Open {hours}", { hours: bakeryHours }))}
              </span>
            )}
          </a>
          {shopHasAccounts && <SocialIcons tenant={shopAccounts} className="mt-3" iconClassName="w-4 h-4" />}
        </div>
      ) : (
        <span aria-hidden="true" />
      )}
    </div>
  );
}

/** "Homes ²" toggle with a full-width panel listing every branch */
export default function BranchSwitcher() {
  const tenants = useBranches();
  const { tenant: current } = useTenant();
  const [open, setOpen] = useState(false);
  const t = useT();
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div ref={rootRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="hs-ui hs-nav-link flex items-center gap-1.5"
        style={{ color: "var(--pen)" }}
        aria-expanded={open}
        aria-controls="branch-switcher"
      >
        {t("Homes")}
        {tenants.length > 0 && <span className="hs-count">{tenants.length + 1}</span>}
        <svg width="10" height="6" viewBox="0 0 20 12" aria-hidden="true" className="transition-transform duration-500" style={{ transform: open ? "rotate(180deg)" : "none" }}>
          <path d="M3 3l7 6 7-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      <div
        id="branch-switcher"
        className={`absolute left-0 right-0 top-full z-50 hs-paper border-b transition-[opacity,translate] duration-500 ${
          open ? "opacity-100 visible translate-y-0" : "opacity-0 invisible -translate-y-2 pointer-events-none"
        }`}
        style={{ transitionTimingFunction: "var(--ease-out)", borderColor: "var(--line)" }}
      >
        <div className="hs-shell py-8 md:py-10 max-h-[calc(100dvh-var(--site-header-h,120px))] overflow-y-auto overscroll-contain">
          <p className="hs-label mb-6 lg:mb-0">{t("Our homes")}</p>
          <ul className="hs-main grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-10 gap-y-0">
            {tenants.map((t) => (
              <li key={t.id} className="grid grid-rows-subgrid row-span-6 pb-9 last:pb-0 sm:pb-9">
                <BranchEntry tenant={t} isCurrent={current?.id === t.id} socials />
              </li>
            ))}
            {tenants.length > 0 && (
              <li className="grid grid-rows-subgrid row-span-6 pb-9 last:pb-0 sm:pb-9">
                <RecolteEntry />
              </li>
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}

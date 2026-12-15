"use client";

import Link from "next/link";
import Tile from "../components/Tile";
import { ArrowRight } from "../components/Icons";
import { useLang, useT } from "@/app/i18n/useT";
import { useTenant } from "@/app/contexts/TenantContext";
import { toImage } from "@/app/utils/photos";
import type { TenantShop } from "@/api/queries";
import { SHOP_COLOR, shopPath } from "@/app/utils/shopPaths";

/**
 * The shop downstairs (The Butter Club) on the branch home page: "red bistro x butter club", the
 * way to its page and one of its photos. Its bakes are on its own page, not listed here (owner
 * 2026-12-16). A client component, like the rest of the home page, so it follows the in-place
 * switch between English and Vietnamese.
 */
export default function ShopTeaser({ shop }: { shop: TenantShop & { slug: string; name: string } }) {
  const lang = useLang();
  const t = useT();
  const { tenant } = useTenant();
  const kind = (lang === "vi" ? shop.kindVi : shop.kind) || t("The bakery downstairs");
  const photo = toImage(shop.photos?.[0], shop.name);
  const href = shopPath(shop, lang);

  return (
    <section className="hs-shell pt-[var(--section)]" aria-labelledby="shop-teaser">
      <h2 className="hs-label mb-8 lg:mb-0">
        <span className="hs-rail-sticky block">{kind}</span>
      </h2>
      <div className="hs-main grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] gap-x-10 gap-y-6 items-center" data-reveal>
        <div>
          <p id="shop-teaser" className="hs-title">
            {tenant?.name && (
              <>
                <span className="whitespace-nowrap" style={{ color: tenant.mainColor || "var(--pen)" }}>
                  {tenant.name.toLowerCase()}
                </span>
                <span style={{ color: "var(--ink-faint)" }}> x </span>
              </>
            )}
            <Link href={href} className="whitespace-nowrap hover:opacity-70 transition-opacity duration-300" style={{ color: SHOP_COLOR }}>
              {shop.name.replace(/^the\s+/i, "").toLowerCase()}
            </Link>
          </p>
          <Link href={href} className="hs-ui hs-nav-link inline-flex items-center gap-1.5 mt-6 text-[1rem]" style={{ color: "var(--pen)" }}>
            {t("See more")} <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
        {photo && (
          // A small landscape photo, on phones too
          <Link href={href} className="block w-full max-w-[20rem]" aria-label={shop.name}>
            <Tile src={photo.src} alt={photo.alt} aspect="3 / 2" sizes="20rem" />
          </Link>
        )}
      </div>
    </section>
  );
}

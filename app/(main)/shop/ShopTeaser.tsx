"use client";

import Link from "next/link";
import Tile from "../components/Tile";
import { ArrowRight } from "../components/Icons";
import { useLang, useT } from "@/app/i18n/useT";
import { toImage } from "@/app/utils/photos";
import type { TenantShop } from "@/api/queries";
import { shopBakes, shopPath, shopTodayKnown } from "@/app/utils/shopPaths";

/**
 * The shop downstairs (The Butter Club) on the branch home page: what it is, a few of its bakes,
 * and the way to its page. A client component, like the rest of the home page, so it follows the
 * in-place switch between English and Vietnamese.
 */
export default function ShopTeaser({ shop }: { shop: TenantShop & { slug: string; name: string } }) {
  const lang = useLang();
  const t = useT();
  const kind = (lang === "vi" ? shop.kindVi : shop.kind) || t("The bakery downstairs");
  const photo = toImage(shop.photos?.[0], shop.name);
  // Today's bakes when the shop has ticked them today, else the first few it makes
  const todayKnown = shopTodayKnown(shop);
  const bakes = shopBakes(shop, lang).filter((b) => !todayKnown || b.today).slice(0, 4);

  return (
    <section className="hs-shell pt-[var(--section)]" aria-labelledby="shop-teaser">
      <h2 id="shop-teaser" className="hs-label mb-8 lg:mb-0">
        <span className="hs-rail-sticky block">{kind}</span>
      </h2>
      <div className="hs-main grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,18rem)] gap-x-10 gap-y-6 items-center" data-reveal>
        <div>
          <p className="hs-title">{shop.name.toLowerCase()}</p>
          {todayKnown && bakes.length > 0 && <p className="hs-note mt-3">{t("On today")}</p>}
          {bakes.length > 0 ? (
            <ul className="flex flex-col border-t mt-5 max-w-[36rem]" style={{ borderColor: "var(--line)" }}>
              {bakes.map((b) => (
                <li key={b.key} className="flex items-baseline justify-between gap-6 py-3.5 border-b" style={{ borderColor: "var(--line)" }}>
                  <span className="text-[clamp(1.25rem,1.9vw,1.625rem)] leading-tight">{b.name}</span>
                  {b.price && (
                    <span className="hs-ui shrink-0 text-[1rem]" style={{ color: "var(--ink-soft)" }}>
                      {b.price}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="hs-lead mt-4 max-w-[44ch]">{t("Bakes, sauces and jams made by hand downstairs, different every day.")}</p>
          )}
          <Link href={shopPath(shop, lang)} className="hs-ui hs-nav-link inline-flex items-center gap-1.5 mt-6 text-[1rem]" style={{ color: "var(--pen)" }}>
            {t("See our bakes")} <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
        {photo && <Tile src={photo.src} alt={photo.alt} aspect="4 / 5" sizes="(max-width: 768px) 92vw, 18rem" />}
      </div>
    </section>
  );
}

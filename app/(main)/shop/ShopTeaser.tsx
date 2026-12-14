"use client";

import Link from "next/link";
import Tile from "../components/Tile";
import { ArrowRight } from "../components/Icons";
import { useLang, useT } from "@/app/i18n/useT";
import { toImage } from "@/app/utils/photos";
import { articleDate } from "@/app/utils/articles";
import type { TenantShop } from "@/api/queries";
import { FRESH_DAYS, shopPath, todaysBakes, type ShopPost } from "@/app/utils/shopPaths";
import BakesList from "./BakesList";

/**
 * The shop downstairs (The Butter Club) on the branch home page: what it is, the latest post
 * while it is fresh, and the way to its page. A client component, like the rest of the home
 * page, so it follows the in-place switch between English and Vietnamese.
 */
export default function ShopTeaser({ shop, latest }: { shop: TenantShop & { slug: string; name: string }; latest?: ShopPost | null }) {
  const lang = useLang();
  const t = useT();
  const kind = (lang === "vi" ? shop.kindVi : shop.kind) || t("The bakery downstairs");
  const fresh = latest && Date.now() - Date.parse(latest.postedAt) < FRESH_DAYS * 86_400_000 ? latest : null;
  const photo = toImage(fresh?.images?.[0] ?? shop.photos?.[0], shop.name);
  // Posts are written in Vietnamese: quoted on the Vietnamese page only
  const bakes = todaysBakes(shop, lang);
  const excerpt = lang === "vi" ? fresh?.text?.split(/\n\s*\n/)[0]?.trim() : undefined;

  return (
    <section className="hs-shell pt-[var(--section)]" aria-labelledby="shop-teaser">
      <h2 id="shop-teaser" className="hs-label mb-8 lg:mb-0">
        <span className="hs-rail-sticky block">{kind}</span>
      </h2>
      <div className="hs-main grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,18rem)] gap-x-10 gap-y-6 items-center" data-reveal>
        <div>
          <p className="hs-title">{shop.name.toLowerCase()}</p>
          {bakes ? (
            <div className="mt-5 max-w-[32rem]">
              <p className="hs-note mb-3">{bakes.today ? t("Today's bakes") : t("Bakes of {date}", { date: articleDate(bakes.date, lang) })}</p>
              <BakesList bakes={bakes} lang={lang} compact />
            </div>
          ) : (
            <p className="hs-lead mt-4 max-w-[44ch]">
              {excerpt && excerpt.length < 280 ? excerpt : t("Bakes, sauces and jams made by hand downstairs, different every day.")}
            </p>
          )}
          <Link href={shopPath(shop, lang)} className="hs-ui hs-nav-link inline-flex items-center gap-1.5 mt-6 text-[1rem]" style={{ color: "var(--pen)" }}>
            {t("See today's bakes")} <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
        {photo && <Tile src={photo.src} alt={photo.alt} aspect="4 / 5" sizes="(max-width: 768px) 92vw, 18rem" />}
      </div>
    </section>
  );
}

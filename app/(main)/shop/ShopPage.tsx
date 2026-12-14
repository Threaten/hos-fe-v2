import Tile from "../components/Tile";
import CmsText, { hasText } from "@/app/components/CmsText";
import { JsonLd } from "@/app/components/JsonLd";
import { format, translate, type Lang } from "@/app/i18n/translate";
import { displayName } from "@/app/utils/tenantServer";
import type { Tenant } from "@/api/queries";
import { toImage } from "@/app/utils/photos";
import { articleDate } from "@/app/utils/articles";
import { buildShopJsonLd, FRESH_DAYS, shopOf, type ShopPost } from "@/app/utils/shop";
import { todaysBakes } from "@/app/utils/shopPaths";
import BakesList from "./BakesList";

/**
 * The shop downstairs (The Butter Club): who it is, where and when, and its latest posts from
 * Threads instead of a menu, since the bakes change with the day. Server component.
 */
export default function ShopPage({ tenant, lang, posts }: { tenant: Tenant; lang: Lang; posts: ShopPost[] }) {
  const shop = shopOf(tenant)!;
  const t = (key: string, values?: Record<string, string>) => format(key, values, lang);
  const vi = lang === "vi";
  const kind = (vi ? shop.kindVi : shop.kind) || t("The bakery downstairs");
  const intro = vi && hasText(shop.introVi) ? shop.introVi : shop.intro;
  const hours = (vi ? shop.hoursVi : shop.hours) || shop.hours;
  const photos = (shop.photos ?? []).flatMap((p, i) => toImage(p, t("{name}, photo {n}", { name: shop.name, n: String(i + 1) })) ?? []);
  const [lead, ...more] = photos;
  const home = displayName(tenant.name);
  const address = tenant.address ? translate(tenant.address, lang) : "";

  const fresh = posts.length > 0 && Date.now() - Date.parse(posts[0].postedAt) < FRESH_DAYS * 86_400_000;
  const noNews = (vi ? shop.noNewsVi : shop.noNews) || t("The bakes change with the day. Come downstairs and see what came out of the oven today.");
  const shown = posts.slice(0, fresh ? 4 : 3);
  const bakes = todaysBakes(shop, lang);

  return (
    <div>
      <JsonLd data={buildShopJsonLd(tenant, lang)} />
      <section className="hs-shell pt-8 md:pt-12 pb-8 md:pb-12" aria-labelledby="shop-heading">
        <div className="hs-main">
          <p className="hs-note mb-6">{kind}</p>
          <h1 id="shop-heading" className="hs-hero animate-rise">
            {shop.name.toLowerCase()}
          </h1>
          <p className="hs-lead mt-8 max-w-[44ch]">
            {address ? t("Downstairs at {name}, {address}.", { name: home, address }) : t("Downstairs at {name}.", { name: home })}
            {hours ? <> {t("Open {hours}.", { hours })}</> : null}
          </p>
        </div>
      </section>

      {lead && (
        <div className="hs-shell">
          <div className="hs-main">
            <Tile src={lead.src} alt={lead.alt} aspect="16 / 9" priority reveal="load" sizes="(max-width: 1024px) 96vw, 78vw" />
          </div>
        </div>
      )}

      {hasText(intro) && (
        <section className="hs-shell pt-8 md:pt-12" aria-label={t("About {name}", { name: shop.name })}>
          <div className="hs-main">
            <CmsText value={intro} className="richtext-content max-w-[44ch]" />
          </div>
        </section>
      )}

      {bakes && <BakesList bakes={bakes} lang={lang} />}

      <section className="hs-shell pt-10 md:pt-16" aria-labelledby="shop-news">
        <h2 id="shop-news" className="hs-label mb-8 lg:mb-0">
          <span className="hs-rail-sticky block">{fresh ? t("Fresh from the oven") : t("From the shop")}</span>
        </h2>
        <div className="hs-main flex flex-col gap-10">
          {!fresh && !bakes && <p className="hs-lead max-w-[44ch]">{noNews}</p>}
          {shown.map((post) => {
            const images = (post.images ?? []).flatMap((p, i) => toImage(p, t("{name}, photo {n}", { name: shop.name, n: String(i + 1) })) ?? []);
            return (
              <article key={post.id} className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-x-10 gap-y-5 items-start" data-reveal>
                {/* The shop writes its posts in Vietnamese */}
                <div lang="vi">
                  <p className="hs-note mb-3" lang={lang}>
                    <time dateTime={post.postedAt}>{articleDate(post.postedAt, lang)}</time>
                  </p>
                  {(post.text ?? "")
                    .split(/\n\s*\n/)
                    .map((p) => p.trim())
                    .filter(Boolean)
                    .map((p, i) => (
                      <p key={i} className="whitespace-pre-line mt-3 first:mt-0 max-w-[44ch]">
                        {p}
                      </p>
                    ))}
                  {post.permalink && (
                    <a href={post.permalink} target="_blank" rel="noopener noreferrer" className="hs-link inline-block mt-4">
                      {t("See it on Threads")}
                    </a>
                  )}
                </div>
                {images.length > 0 && (
                  <ul className={`grid gap-3 ${images.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
                    {images.slice(0, 4).map((img) => (
                      <li key={img.src}>
                        <Tile src={img.src} alt={img.alt} aspect="4 / 5" sizes="(max-width: 1024px) 46vw, 20vw" />
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            );
          })}
          {(shop.threads || shop.instagram) && (
            <p className="flex flex-wrap gap-x-6 gap-y-2">
              {shop.threads && (
                <a href={shop.threads} target="_blank" rel="noopener noreferrer" className="hs-link">
                  {t("Today's bakes on Threads")}
                </a>
              )}
              {shop.instagram && (
                <a href={shop.instagram} target="_blank" rel="noopener noreferrer" className="hs-link">
                  Instagram
                </a>
              )}
            </p>
          )}
        </div>
      </section>

      {more.length > 0 && (
        <section className="hs-shell pt-10 md:pt-16 pb-4" aria-label={t("Photos of {name}", { name: shop.name })}>
          <ul className="hs-main grid grid-cols-2 lg:grid-cols-3 gap-x-3 md:gap-x-5 gap-y-8" data-reveal-stagger>
            {more.slice(0, 6).map((img) => (
              <li key={img.src} data-reveal>
                <Tile src={img.src} alt={img.alt} aspect="15 / 16" sizes="(max-width: 1024px) 46vw, 26vw" />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

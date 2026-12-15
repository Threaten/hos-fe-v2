import Tile from "../components/Tile";
import BakeCarousel from "./BakeCarousel";
import CmsText, { hasText } from "@/app/components/CmsText";
import { JsonLd } from "@/app/components/JsonLd";
import { format, translate, type Lang } from "@/app/i18n/translate";
import { displayName } from "@/app/utils/tenantServer";
import type { Tenant } from "@/api/queries";
import { toImage } from "@/app/utils/photos";
import { resolveBackendMediaUrl } from "@/app/utils/media";
import { buildShopJsonLd, shopOf } from "@/app/utils/shop";
import { shopBakes, shopHours, shopTodayKnown, endSentence } from "@/app/utils/shopPaths";

/**
 * The shop's own colours (owner 2026-12-15): white paper and black ink, header and footer included,
 * while its page is open, with its logo in black. html:root outranks the branch colour the layout
 * sets on :root.
 */
const SHOP_THEME = `html:root{--paper:oklch(99.2% 0.002 90);--paper-2:oklch(96.5% 0.003 90);--ink:oklch(17% 0.004 75);--ink-soft:oklch(42% 0.004 75);--ink-faint:oklch(58% 0.004 75);--color-main:oklch(17% 0.004 75)}`;

/**
 * The shop downstairs (The Butter Club): a landing page. Who it is and where, the kinds of bakes it
 * makes (CMS "Our bakes"), and its photos. Server component.
 */
export default function ShopPage({ tenant, lang }: { tenant: Tenant; lang: Lang }) {
  const shop = shopOf(tenant)!;
  const t = (key: string, values?: Record<string, string>) => format(key, values, lang);
  const vi = lang === "vi";
  const kind = (vi ? shop.kindVi : shop.kind) || t("The bakery downstairs");
  const intro = vi && hasText(shop.introVi) ? shop.introVi : shop.intro;
  const hours = shopHours(shop, lang);
  const logo = resolveBackendMediaUrl(shop.logo);
  const photos = (shop.photos ?? []).flatMap((p, i) => toImage(p, t("{name}, photo {n}", { name: shop.name, n: String(i + 1) })) ?? []);
  const [lead, ...more] = photos;
  const home = displayName(tenant.name);
  const address = tenant.address ? translate(tenant.address, lang) : "";
  const bakes = shopBakes(shop, lang);
  // Every bake is shown; when today's are ticked (today, Saigon time) the others are faded
  const todayKnown = shopTodayKnown(shop);
  const onToday = bakes.filter((b) => b.today).length;
  // Today's first, then the rest, each in the CMS order
  const shown = todayKnown ? [...bakes.filter((b) => b.today), ...bakes.filter((b) => !b.today)] : bakes;
  const note = (vi ? shop.noNewsVi : shop.noNews) || t("The bakes change with the day. Come downstairs and see what came out of the oven today.");

  return (
    <div>
      <style>{SHOP_THEME}</style>
      <JsonLd data={buildShopJsonLd(tenant, lang)} />

      {/* 1. Who and where, with the intro right under the name */}
      <section className="hs-shell pt-8 md:pt-12" aria-labelledby="shop-heading">
        <div className="hs-main">
          <p className="hs-note mb-6">{kind}</p>
          <h1 id="shop-heading" className="hs-hero animate-rise">
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logo} alt={shop.name} className="block h-auto w-[min(100%,46rem)] brightness-0" />
            ) : (
              shop.name.toLowerCase()
            )}
          </h1>
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-10 gap-y-6 items-start">
            <p className="hs-lead max-w-[36ch]">
              {address ? t("Downstairs at {name}, {address}.", { name: home, address }) : t("Downstairs at {name}.", { name: home })}
              {hours ? <> {endSentence(t("Open {hours}", { hours }))}</> : null}
            </p>
            {hasText(intro) && <CmsText value={intro} className="richtext-content max-w-[60ch]" />}
          </div>
        </div>
      </section>

      {/* 2. The kinds of bakes */}
      {bakes.length > 0 && (
        <section className="hs-shell pt-10 md:pt-16" aria-labelledby="shop-bakes">
          <h2 id="shop-bakes" className="hs-label mb-8 lg:mb-0">
            <span className="hs-rail-sticky block">{t("Our bakes")}</span>
          </h2>
          <div className="hs-main">
            {todayKnown && (
              <p className="hs-note mb-8">
                {t("On today: {n} of our {total} bakes.", { n: String(onToday), total: String(bakes.length) })}
              </p>
            )}
            <ul className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-3 md:gap-x-5 gap-y-10" data-reveal-stagger>
              {shown.map((b) => {
                const imgs = b.photos.flatMap((p, i) => toImage(p, b.photos.length > 1 ? `${b.name}, ${i + 1}` : b.name) ?? []);
                const off = todayKnown && !b.today;
                return (
                  <li key={b.key} data-reveal>
                    {/* Faded on an inner box: the reveal animation sets the item's own opacity */}
                    <div className={`transition-[filter,opacity] duration-500 ${off ? "grayscale opacity-40 hover:opacity-80 hover:grayscale-0" : ""}`}>
                    {imgs.length ? (
                      <BakeCarousel
                        photos={imgs}
                        name={b.name}
                        sizes="(max-width: 1024px) 46vw, (max-width: 1280px) 26vw, 19vw"
                        labels={{ previous: t("Previous photo"), next: t("Next photo"), photo: t("Photo {n}") }}
                      />
                    ) : (
                      // No photo yet: the shop's logo stands in until one is added in the CMS
                      <div className="relative flex items-center justify-center" style={{ aspectRatio: "4 / 5", background: "var(--paper-2)" }} aria-hidden="true">
                        {logo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={logo} alt="" className="w-[62%] h-auto brightness-0 opacity-25" />
                        ) : (
                          <span className="hs-title opacity-30">{shop.name.toLowerCase()}</span>
                        )}
                      </div>
                    )}
                    <p className="hs-title mt-4 [overflow-wrap:anywhere]">{b.name}</p>
                    {b.price && (
                      <p className="hs-ui mt-1.5" style={{ color: "var(--ink-soft)" }}>
                        {b.price}
                      </p>
                    )}
                    {todayKnown && b.today && (
                      <p className="hs-ui mt-1.5 inline-flex items-center gap-1.5" style={{ color: "var(--ink)" }}>
                        <span className="inline-block w-1.5 h-1.5 rounded-full" style={{ background: "oklch(62% 0.15 145)" }} aria-hidden="true" />
                        {t("On today")}
                      </p>
                    )}
                    {b.note && <p className="mt-2 max-w-[40ch]" style={{ color: "var(--ink-soft)" }}>{b.note}</p>}
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="hs-note mt-10">{note}</p>
          </div>
        </section>
      )}

      {/* 3. Photos */}
      {lead && (
        <section className="hs-shell pt-10 md:pt-16" aria-label={t("Photos of {name}", { name: shop.name })}>
          <div className="hs-main">
            <Tile src={lead.src} alt={lead.alt} aspect="16 / 9" reveal="load" sizes="(max-width: 1024px) 96vw, 78vw" />
            {more.length > 0 && (
              <ul className="grid grid-cols-2 lg:grid-cols-3 gap-x-3 md:gap-x-5 gap-y-8 mt-3 md:mt-5" data-reveal-stagger>
                {more.slice(0, 11).map((img) => (
                  <li key={img.src} data-reveal>
                    <Tile src={img.src} alt={img.alt} aspect="15 / 16" sizes="(max-width: 1024px) 46vw, 26vw" />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {/* Where it posts */}
      {(shop.threads || shop.instagram) && (
        <section className="hs-shell pt-10 md:pt-14 pb-4">
          <p className="hs-main flex flex-wrap gap-x-6 gap-y-2">
            {shop.instagram && (
              <a href={shop.instagram} target="_blank" rel="noopener noreferrer" className="hs-link">
                Instagram
              </a>
            )}
            {shop.threads && (
              <a href={shop.threads} target="_blank" rel="noopener noreferrer" className="hs-link">
                Threads
              </a>
            )}
          </p>
        </section>
      )}
    </div>
  );
}

import Tile from "../components/Tile";
import CmsText, { hasText } from "@/app/components/CmsText";
import { JsonLd } from "@/app/components/JsonLd";
import { format, translate, type Lang } from "@/app/i18n/translate";
import { displayName } from "@/app/utils/tenantServer";
import type { Tenant } from "@/api/queries";
import { toImage } from "@/app/utils/photos";
import { resolveBackendMediaUrl } from "@/app/utils/media";
import { buildShopJsonLd, shopOf } from "@/app/utils/shop";
import { shopBakes } from "@/app/utils/shopPaths";

/**
 * The shop's own colours (owner 2026-12-15): its logo is butter-cream ink on black, so the whole
 * page, header and footer included, turns dark with cream ink while it is open. html:root outranks
 * the branch colour the layout sets on :root.
 */
const SHOP_THEME = `html:root{color-scheme:dark;--paper:oklch(16.5% 0.006 75);--paper-2:oklch(21% 0.008 75);--ink:oklch(93% 0.045 92);--ink-soft:oklch(80% 0.035 88);--ink-faint:oklch(64% 0.025 85);--color-main:oklch(91% 0.075 92)}`;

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
  const hours = (vi ? shop.hoursVi : shop.hours) || shop.hours;
  const logo = resolveBackendMediaUrl(shop.logo);
  const photos = (shop.photos ?? []).flatMap((p, i) => toImage(p, t("{name}, photo {n}", { name: shop.name, n: String(i + 1) })) ?? []);
  const [lead, ...more] = photos;
  const home = displayName(tenant.name);
  const address = tenant.address ? translate(tenant.address, lang) : "";
  const bakes = shopBakes(shop, lang);
  const withPhoto = bakes.flatMap((b) => {
    const img = toImage(b.photo, b.name);
    return img ? [{ ...b, img }] : [];
  });
  const plain = bakes.filter((b) => !toImage(b.photo, b.name));
  const note = (vi ? shop.noNewsVi : shop.noNews) || t("The bakes change with the day. Come downstairs and see what came out of the oven today.");

  const Price = ({ price }: { price?: string }) =>
    price ? (
      <span className="hs-ui shrink-0" style={{ color: "var(--ink-soft)" }}>
        {price}
      </span>
    ) : null;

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
              <img src={logo} alt={shop.name} className="block h-auto w-[min(100%,46rem)]" />
            ) : (
              shop.name.toLowerCase()
            )}
          </h1>
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-10 gap-y-6 items-start">
            <p className="hs-lead max-w-[36ch]">
              {address ? t("Downstairs at {name}, {address}.", { name: home, address }) : t("Downstairs at {name}.", { name: home })}
              {hours ? <> {t("Open {hours}.", { hours })}</> : null}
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
            {withPhoto.length > 0 && (
              <ul className="grid grid-cols-2 lg:grid-cols-3 gap-x-3 md:gap-x-5 gap-y-10" data-reveal-stagger>
                {withPhoto.map((b) => (
                  <li key={b.key} data-reveal>
                    <Tile src={b.img.src} alt={b.img.alt} aspect="4 / 5" sizes="(max-width: 1024px) 46vw, 26vw" />
                    <p className="flex items-baseline justify-between gap-4 mt-4">
                      <span className="hs-title">{b.name}</span>
                      <Price price={b.price} />
                    </p>
                    {b.note && <p className="mt-2 max-w-[40ch]" style={{ color: "var(--ink-soft)" }}>{b.note}</p>}
                  </li>
                ))}
              </ul>
            )}
            {plain.length > 0 && (
              <ul className={`flex flex-col border-t max-w-[44rem] ${withPhoto.length ? "mt-12" : ""}`} style={{ borderColor: "var(--line)" }} data-reveal>
                {plain.map((b) => (
                  <li key={b.key} className="py-4 border-b" style={{ borderColor: "var(--line)" }}>
                    <p className="flex items-baseline justify-between gap-6">
                      <span className="hs-title">{b.name}</span>
                      <Price price={b.price} />
                    </p>
                    {b.note && <p className="mt-1 max-w-[52ch]" style={{ color: "var(--ink-soft)" }}>{b.note}</p>}
                  </li>
                ))}
              </ul>
            )}
            <p className="hs-note mt-6">{note}</p>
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

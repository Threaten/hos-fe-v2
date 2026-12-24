import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { resolveBackendMediaUrl } from "@/app/utils/media";
import { categoryOf, fetchCategories, fetchProducts, fetchSite, isMedia, isShopOpen, type RecolteProduct } from "../_lib/data";
import { mixByCategory } from "../_lib/product";
import { inSeason, saigonMonth, signed, vnd } from "../_lib/format";
import { ProductGrid, ProductVisual } from "../_components/ProductCard";
import Faq from "../_components/Faq";
import Logo from "../_components/Logo";
import Prose from "../_components/Prose";
import { dict } from "../_lib/dict";
import { href as hrefFor, isLang, shelfHref, type Lang } from "../_lib/i18n";
import { alternatesFor, organizationLd } from "../_lib/seo";
import { JsonLd } from "@/app/components/JsonLd";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const revalidate = 60;

const img = (m: unknown) => (isMedia(m) ? resolveBackendMediaUrl(m) : "");

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  return isLang(lang) ? { alternates: alternatesFor(lang, "/") } : {};
}

/**
 * The home page reads like a good grocer's price list: one sentence, this month's jars as a menu,
 * then how they are made, the shelves, what to eat them with, the story, gifts and questions.
 * Sections are divided by hairlines and space, not by coloured bands. Pictures appear only where
 * the CMS has a real photo.
 */
export default async function RecolteHome({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = dict(lang);
  const h = t.homePage;
  const href = (p: string) => hrefFor(lang, p);
  const [site, products, categories] = await Promise.all([fetchSite(lang), fetchProducts(lang), fetchCategories(lang)]);
  const month = saigonMonth();
  const seasonal = products.filter((p) => inSeason(p.season, month) && p.stock !== "out");
  const featured = products.filter((p) => p.featured);
  // three different shapes up top: a jam, a bottled sauce or syrup, a gift box when there is one
  const pick = (cat: string) => (featured.length ? featured : products).find((p) => categoryOf(p)?.slug === cat) ?? products.find((p) => categoryOf(p)?.slug === cat);
  const shelf = [...new Set([pick("mut"), pick("xot") ?? pick("siro"), pick("hop-qua") ?? pick("siro")].filter(Boolean))] as RecolteProduct[];
  // eight jars across every kind, the ones in season first within each kind
  const onSale = products.filter((p) => p.stock !== "out");
  const mixed = mixByCategory([...seasonal, ...onSale.filter((p) => !seasonal.includes(p))]);
  // the three jars on the hero shelf are not shown again straight below it, unless the shelf would run short
  const fresh = mixed.filter((p) => !shelf.includes(p));
  const menu = (fresh.length >= 8 ? fresh : mixed).slice(0, 8);
  const allSeasonal = menu.length > 0 && menu.every((p) => seasonal.includes(p));
  const gift = products.find((p) => (p.badges ?? []).includes("gift") && categoryOf(p)?.slug === "hop-qua") ?? products.find((p) => (p.badges ?? []).includes("gift"));
  const origins = [...new Set(products.filter((p) => categoryOf(p)?.slug !== "hop-qua").map((p) => p.origin?.split(",")[0]?.trim()).filter(Boolean))] as string[];
  const promises = site.promises?.length ? site.promises : h.promises;
  const process: { title?: string | null; text?: string | null; image?: unknown }[] = site.process?.length ? site.process : h.process;
  const heroTitle = (site.hero?.title || h.title).split("\n");
  const heroImage = img(site.hero?.image);
  const storyImage = img(site.storyImage);
  const giftImage = img(site.gifts?.image);

  return (
    <>
      <JsonLd data={organizationLd(site, lang)} />
      {/* ── Opening: the jar label, then three jars ──────────*/}
      <section className="rs-wrap pb-[var(--rs-section)] pt-16 text-center md:pt-28">
        <div>
        <p className="rs-eyebrow">{site.hero?.eyebrow || t.label.kicker}</p>
        <h1 className="rs-display rs-h1 mx-auto mt-6 max-w-[20ch]">
          {heroTitle.map((line, i) => (
            <span key={i} className="block">
              {line}
            </span>
          ))}
        </h1>
        <p className="rs-eyebrow mt-7">{t.label.range}</p>
        <p className="rs-lead mx-auto mt-8 max-w-[36rem]">{site.hero?.text || h.text}</p>
        <div className="relative z-10 mt-10 flex flex-wrap items-center justify-center gap-3">
          <Link href={href("/san-pham")} className="rs-btn">
            {h.shop} <ArrowRight size={15} />
          </Link>
          <Link href={href("/cau-chuyen")} className="rs-btn rs-btn--ghost">
            {h.story}
          </Link>
        </div>
        </div>

        {heroImage ? (
          <div className="rs-tile mt-16 aspect-[4/5] sm:aspect-[16/9]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={heroImage} alt="" className="absolute inset-0 h-full w-full object-cover" />
          </div>
        ) : (
          shelf.length > 0 && (
            <ul className="-mx-[var(--rs-gutter)] mt-16 flex snap-x snap-mandatory scroll-px-[var(--rs-gutter)] gap-4 overflow-x-auto [scrollbar-width:none] px-[var(--rs-gutter)] pb-2 text-left sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0">
              {shelf.map((p) => (
                <li key={p.id} className="w-[72%] shrink-0 snap-start sm:w-auto">
                  <Link href={href(`/san-pham/${p.slug}`)} className="group block">
                    <ProductVisual product={p} className="aspect-[4/5]" priority />
                    <span className="mt-4 flex items-baseline justify-between gap-3">
                      <span className="rs-display truncate text-[1.125rem] sm:text-[1.25rem]">{p.name}</span>
                      <span className="shrink-0 text-[0.9375rem] font-semibold tabular-nums">{vnd(p.price, lang)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )
        )}
      </section>

      {/* ── This month's jars ─────────────────────────────── */}
      {menu.length > 0 && (
        <section className="rs-wrap">
          <div className="mb-12 text-center">
            <p className="rs-eyebrow">{allSeasonal ? h.seasonEyebrow(month) : h.loved}</p>
            <h2 className="rs-display rs-h2 mt-3">{allSeasonal ? h.seasonTitle : h.lovedTitle}</h2>
          </div>
          <ProductGrid products={menu} lang={lang} shopOpen={isShopOpen(site)} />
          <div className="mt-14 text-center">
            <Link href={href("/san-pham")} className="rs-btn rs-btn--ghost">
              {h.seeAll(products.length)} <ArrowRight size={15} />
            </Link>
          </div>
        </section>
      )}

      {/* ── What we promise ───────────────────────────────── */}
      <section className="rs-wrap py-[var(--rs-section)]">
        <ul className="grid grid-cols-2 gap-x-6 gap-y-10 sm:gap-x-10 lg:grid-cols-4">
          {promises.map((p, i) => (
            <li key={i} className="border-t border-[var(--rs-line)] pt-5">
              <p className="rs-display text-[1.25rem]">{p.title}</p>
              {p.text && <p className="mt-2 text-[0.9375rem] text-[var(--rs-ink-soft)]">{p.text}</p>}
            </li>
          ))}
        </ul>
        {origins.length > 2 && (
          <p className="mt-14 max-w-[52rem] text-[0.9375rem] text-[var(--rs-ink-soft)]">
            {h.originsLead} <span className="text-[var(--rs-ink)]">{listOf(origins, lang)}</span>.
          </p>
        )}
      </section>

      {/* ── How it is made ────────────────────────────────── */}
      <section className="rs-solid py-[var(--rs-section)]">
        <div className="rs-wrap grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16">
          <div>
            <h2 className="rs-display rs-h2">{h.processTitle}</h2>
            <p className="mt-6 text-[var(--rs-ink-soft)]">{h.processText}</p>
          </div>
          <ol className="grid gap-10 md:grid-cols-3 md:gap-8">
            {process.map((s, i) => {
              const src = img(s.image);
              return (
                <li key={i} className="border-t-[1.5px] border-[var(--rs-ink)] pt-5">
                  <p className="rs-display mb-6 text-[3.5rem] leading-none tabular-nums">{String(i + 1).padStart(2, "0")}</p>
                  {src && (
                    <div className="rs-tile mb-5 aspect-[4/3] rounded-[8px]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
                    </div>
                  )}
                  <h3 className="rs-display rs-h3">{s.title}</h3>
                  {s.text && <p className="mt-2 text-[0.9375rem] text-[var(--rs-ink-soft)]">{s.text}</p>}
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* ── The shelves ───────────────────────────────────── */}
      {categories.length > 0 && (
        <section className="rs-wrap py-[var(--rs-section)]">
          <h2 className="rs-display rs-h2 mb-12 text-center">{h.shelves}</h2>
          <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {categories.map((c) => {
              const inShelf = products.filter((p) => categoryOf(p)?.id === c.id);
              const lead = inShelf.find((p) => p.color) ?? inShelf[0];
              return (
                <li key={c.id}>
                  <Link
                    href={shelfHref(lang, c.slug)}
                    className="rs-tint group flex h-full min-h-[13rem] flex-col p-5 sm:min-h-[16rem] sm:p-6"
                    style={{ "--tint": lead?.color || undefined } as CSSProperties}
                  >
                    <span className="flex items-start justify-between gap-3 text-[0.6875rem] font-medium uppercase tracking-[0.1em]">
                      <span>{c.nameFr && c.nameFr !== c.name ? c.nameFr : "Bonne Saison"}</span>
                      <span className="whitespace-nowrap tabular-nums">{h.jars(inShelf.length)}</span>
                    </span>
                    <span className="mt-auto pt-8">
                      <span className="rs-display block whitespace-nowrap text-[1.625rem] leading-none sm:text-[2.75rem]">{c.name}</span>
                      {c.intro && <span className="mt-3 hidden text-[0.875rem] leading-relaxed text-[var(--rs-ink-soft)] sm:block">{c.intro}</span>}
                      <ArrowRight size={18} className="mt-4 transition-transform duration-300 group-hover:translate-x-1" />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* ── What to eat it with ───────────────────────────── */}
      {(site.pairings?.length ?? 0) > 0 && (
        <section className="rs-wrap pb-[var(--rs-section)]">
          <h2 className="rs-display rs-h2 mb-12 text-center">{h.pairingsTitle}</h2>
          <div className="grid gap-10 md:grid-cols-3 md:gap-8">
            {site.pairings!.map((p, i) => {
              const src = img(p.image);
              const product =
                p.product && typeof p.product === "object"
                  ? p.product
                  : products.find((x) => x.id === p.product) ?? namedIn(`${p.title ?? ""} ${p.text ?? ""}`, products);
              return (
                <article
                  key={i}
                  className={src ? "" : "rs-tint p-6 sm:p-7"}
                  style={src ? undefined : ({ "--tint": product?.color || undefined } as CSSProperties)}
                >
                  {/* Only a real photo earns a picture slot */}
                  {src && (
                    <div className="rs-tile mb-5 aspect-[4/3] rounded-[8px]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
                    </div>
                  )}
                  <h3 className="rs-display rs-h3">{p.title}</h3>
                  {p.text && <p className="mt-2 text-[0.9375rem] text-[var(--rs-ink-soft)]">{p.text}</p>}
                  {product && (
                    <Link href={href(`/san-pham/${product.slug}`)} className="rs-link mt-3 inline-block text-sm">
                      {t.product.use(product.name)}
                    </Link>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* ── The story ─────────────────────────────────────── */}
      <section className="mb-[var(--rs-section)] bg-[var(--rs-paper-2)] py-[var(--rs-section)]">
        <div className={`rs-wrap grid gap-12 lg:gap-20 ${storyImage ? "lg:grid-cols-2 lg:items-center" : "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]"}`}>
          {storyImage ? (
            <div className="rs-tile aspect-[4/5] rounded-[8px] sm:aspect-[5/4] lg:aspect-[4/5]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={storyImage} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
            </div>
          ) : (
            <div>
              <Logo className="mb-8 w-12" />
              <h2 className="rs-display rs-h2">{site.storyTitle || h.storyTitle}</h2>
            </div>
          )}
          <div>
            {storyImage && <h2 className="rs-display rs-h2 mb-8">{site.storyTitle || h.storyTitle}</h2>}
            <Prose value={site.story} className="rs-lead" />
            {site.signature && <p className="rs-italic mt-6 text-lg text-[var(--rs-ink-soft)]">{signed(site.signature)}</p>}
            <Link href={href("/cau-chuyen")} className="rs-btn rs-btn--ghost mt-10">
              {h.readOn}
            </Link>
          </div>
        </div>
      </section>

      {/* ── Gifts ─────────────────────────────────────────── */}
      <section id="qua-tang" className="rs-wrap scroll-mt-24 pb-[var(--rs-section)]">
        <div className={`rs-label grid gap-10 p-8 text-left sm:p-14 ${giftImage ? "lg:grid-cols-2 lg:items-center" : "lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-end"}`}>
          <div className="max-w-2xl">
            <p className="rs-eyebrow mb-5">{t.nav.gifts}</p>
            <h2 className="rs-display rs-h2">{site.gifts?.title || h.giftsTitle}</h2>
            <p className="rs-lead mt-5">{site.gifts?.text || h.giftsText}</p>
          </div>
          <div className={`flex flex-wrap items-center gap-6 ${giftImage ? "lg:col-start-1" : "lg:justify-self-end"}`}>
              {gift && (
                <Link href={href(`/san-pham/${gift.slug}`)} className="rs-btn">
                  {gift.name}
                </Link>
              )}
              <Link href={href("/qua-tet")} className="rs-link text-[0.9375rem]">
                {t.nav.tet}
              </Link>
              {(site.zalo || site.phone) && (
                <a href={site.zalo ? `https://zalo.me/${site.zalo.replace(/\D/g, "")}` : `tel:${site.phone}`} className="rs-link text-[0.9375rem]">
                  {h.giftsCompany}
                </a>
              )}
          </div>
          {giftImage && (
            <div className="rs-tile aspect-[5/4] rounded-[8px] lg:col-start-2 lg:row-span-2 lg:row-start-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={giftImage} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
            </div>
          )}
        </div>
      </section>

      {/* ── Questions ─────────────────────────────────────── */}
      {(site.faq?.length ?? 0) > 0 && (
        <section className="border-t border-[var(--rs-line)] py-[var(--rs-section)]">
          <div className="rs-wrap grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16">
            <div>
              <h2 className="rs-display rs-h2">{h.faqTitle}</h2>
              <Link href={href("/hoi-dap")} className="rs-link mt-6 inline-block text-[0.9375rem]">
                {h.faqMore}
              </Link>
            </div>
            <Faq items={site.faq!.slice(0, 4)} />
          </div>
        </section>
      )}
    </>
  );
}

/** The product a pairing's words name ("một thìa mứt tắc mật ong"), longest name first */
function namedIn(words: string, products: RecolteProduct[]): RecolteProduct | null {
  const text = words.toLocaleLowerCase("vi");
  return (
    [...products]
      .sort((a, b) => b.name.length - a.name.length)
      .find((p) => text.includes(p.name.toLocaleLowerCase("vi"))) ?? null
  );
}

/** "Đà Lạt, Cái Mơn và Tây Ninh" */
function listOf(items: string[], lang: Lang): string {
  if (items.length < 2) return items.join("");
  return `${items.slice(0, -1).join(", ")} ${lang === "en" ? "and" : "và"} ${items[items.length - 1]}`;
}

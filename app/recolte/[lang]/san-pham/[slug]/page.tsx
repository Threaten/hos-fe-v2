import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { resolveBackendMediaUrl } from "@/app/utils/media";
import { plainText } from "@/app/components/CmsText";
import { JsonLd } from "@/app/components/JsonLd";
import { RECOLTE_URL, categoryOf, fetchProduct, fetchProducts, fetchSite, isShopOpen } from "../../../_lib/data";
import { inSeason, seasonLabel, vnd } from "../../../_lib/format";
import { dict } from "../../../_lib/dict";
import { href as hrefFor, isLang, shelfHref } from "../../../_lib/i18n";
import { alternatesFor, availability, breadcrumbLd, describe, defaultShareImage, offerTerms } from "../../../_lib/seo";
import { cartItem, photosOf } from "../../../_lib/product";
import { ProductGrid, ProductVisual } from "../../../_components/ProductCard";
import { AddToCart } from "../../../_components/AddToCart";
import ServiceNotes from "../../../_components/ServiceNotes";
import Prose from "../../../_components/Prose";

export const revalidate = 60;

type Props = { params: Promise<{ slug: string; lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, lang } = await params;
  if (!isLang(lang)) return {};
  const [product, site] = await Promise.all([fetchProduct(slug, lang), fetchSite(lang)]);
  if (!product) return {};
  const description = product.meta?.description ? describe(lang, site, product.meta.description) : describe(lang, site, product.tagline, plainText(product.description), product.origin && `${dict(lang).product.origin}: ${product.origin}`);
  const image = photosOf(product)[0];
  return {
    title: product.meta?.title || `${product.name}${product.size ? ` (${product.size.split("·")[0].trim()})` : ""}`,
    description,
    alternates: alternatesFor(lang, `/san-pham/${product.slug}`),
    openGraph: { title: product.name, description, images: [image ? resolveBackendMediaUrl(image) : defaultShareImage(lang)] },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug, lang } = await params;
  if (!isLang(lang)) notFound();
  const t = dict(lang);
  const href = (p: string) => hrefFor(lang, p);
  const [product, all, site] = await Promise.all([fetchProduct(slug, lang), fetchProducts(lang), fetchSite(lang)]);
  if (!product) notFound();

  const shopOpen = isShopOpen(site);
  const photos = photosOf(product);
  const category = categoryOf(product);
  const soldOut = product.stock === "out";
  const season = inSeason(product.season);
  const related = all.filter((p) => p.id !== product.id && (categoryOf(p)?.id === category?.id || inSeason(p.season))).slice(0, 4);
  const details = [
    [t.product.origin, product.origin],
    [t.product.season, (product.season ?? []).length ? seasonLabel(product.season, t) : null],
    [t.product.ingredients, product.ingredients],
    [t.product.sugar, product.sugar],
    [t.product.pairing, product.pairing],
    [t.product.storage, product.storage],
    [t.product.shelfLife, product.shelfLife],
    [t.product.batch, product.batch],
  ].filter(([, v]) => v) as [string, string][];

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: product.name,
          description: product.tagline || plainText(product.description).slice(0, 300),
          image: photos.map((p) => resolveBackendMediaUrl(p)),
          brand: { "@type": "Brand", name: "Bonne Saison" },
          url: `${RECOLTE_URL}${href(`/san-pham/${product.slug}`)}`,
          offers: {
            "@type": "Offer",
            priceCurrency: "VND",
            price: product.price,
            availability: availability(site, product.stock),
            url: `${RECOLTE_URL}${href(`/san-pham/${product.slug}`)}`,
            ...offerTerms(site, lang, product.price),
          },
        }}
      />
      <JsonLd
        data={breadcrumbLd(lang, [
          [t.nav.shop, "/san-pham"],
          ...(category ? [[category.name, `/san-pham?${lang === "en" ? "type" : "loai"}=${category.slug}`] as [string, string]] : []),
          [product.name, `/san-pham/${product.slug}`],
        ])}
      />
      <div className="rs-wrap pt-8">
        <nav aria-label={t.product.breadcrumb} className="text-sm text-[var(--rs-ink-faint)]">
          <Link href={href("/san-pham")} className="hover:text-[var(--rs-jam)]">{t.nav.shop}</Link>
          {category && (
            <>
              {" / "}
              <Link href={shelfHref(lang, category.slug)} className="hover:text-[var(--rs-jam)]">{category.name}</Link>
            </>
          )}
        </nav>
      </div>

      <section className="rs-wrap grid gap-10 pb-[var(--rs-section)] pt-6 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
        <div className="grid gap-4 lg:sticky lg:top-24 lg:self-start">
          {photos.length > 1 ? (
            <div className="grid grid-cols-2 gap-4">
              {photos.map((ph, i) => (
                <div key={i} className={`rs-tile rounded-[8px] ${i === 0 ? "col-span-2 aspect-[5/4]" : "aspect-square"}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={resolveBackendMediaUrl(ph)} alt={ph.alt || product.name} className="absolute inset-0 h-full w-full object-cover" loading={i ? "lazy" : "eager"} />
                </div>
              ))}
            </div>
          ) : (
            <ProductVisual product={product} className="aspect-[4/5] sm:aspect-square" priority />
          )}
        </div>

        <div className="lg:pt-6">
          <div className="mb-6 flex flex-wrap gap-2">
            {season && !soldOut && (
              <span className="rs-tag text-[var(--rs-jam)]">{t.product.inSeason}</span>
            )}
            {(product.badges ?? []).filter((b) => shopOpen || b !== "best").map((b) => (
              <span key={b} className="rs-tag">{t.badge[b]}</span>
            ))}
            {!shopOpen && <span className="rs-tag rs-tag--fill">{t.comingSoon.tag}</span>}
            {shopOpen && product.stock && t.stock[product.stock] && <span className="rs-tag rs-tag--fill">{t.stock[product.stock]}</span>}
          </div>
          {product.nameFr && <p className="rs-italic text-xl text-[var(--rs-ink-faint)]">{product.nameFr}</p>}
          <h1 className="rs-display mt-1 text-[clamp(2.25rem,4vw,3.5rem)]">{product.name}</h1>
          {product.tagline && <p className="rs-lead mt-4">{product.tagline}</p>}

          <p className="mt-8 flex items-baseline gap-3 text-2xl tabular-nums">
            {vnd(product.price, lang)}
            {product.comparePrice && product.comparePrice > product.price && (
              <s className="text-base text-[var(--rs-ink-faint)]">{vnd(product.comparePrice, lang)}</s>
            )}
            {product.size && <span className="text-base text-[var(--rs-ink-faint)]">· {product.size}</span>}
          </p>

          <div className="mt-8">
            <AddToCart item={cartItem(product)} soldOut={soldOut} preorder={product.stock === "preorder"} />
          </div>
          <ServiceNotes lang={lang} freeFrom={site.freeShippingFrom} cod={site.cod} className="mt-8" />

          <Prose value={product.description} className="mt-12 border-t border-[var(--rs-line)] pt-10 text-[1.0625rem] leading-[1.75]" />

          {details.length > 0 && (
            <dl className="mt-10 border-t border-[var(--rs-line)]">
              {details.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[9rem_1fr] gap-4 border-b border-[var(--rs-line)] py-4 text-[0.9375rem]">
                  <dt className="text-[var(--rs-ink-faint)]">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </section>

      {related.length > 0 && (
        <section className="border-t border-[var(--rs-line)] py-[var(--rs-section)]">
          <div className="rs-wrap">
            <h2 className="rs-display rs-h2 mb-10">
              {t.product.related[0]}
              {t.product.related[1]}
            </h2>
            <ProductGrid products={related.slice(0, 4)} lang={lang} shopOpen={shopOpen} />
          </div>
        </section>
      )}
    </>
  );
}

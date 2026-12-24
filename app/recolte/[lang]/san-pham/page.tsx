import type { Metadata } from "next";
import Link from "next/link";
import { categoryOf, fetchCategories, fetchProducts, fetchSite, isShopOpen } from "../../_lib/data";
import { mixByCategory } from "../../_lib/product";
import { inSeason, saigonMonth } from "../../_lib/format";
import { ProductGrid } from "../../_components/ProductCard";
import { dict } from "../../_lib/dict";
import { isLang, shelfHref, shelfParam } from "../../_lib/i18n";
import { alternatesFor, breadcrumbLd, defaultShareImage, describe, shelfAlternates } from "../../_lib/seo";
import { JsonLd } from "@/app/components/JsonLd";
import { notFound } from "next/navigation";

export const revalidate = 60;

type Props = { params: Promise<{ lang: string }>; searchParams: Promise<{ loai?: string; type?: string }> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const t = dict(lang);
  const q = await searchParams;
  const [products, categories, site] = await Promise.all([fetchProducts(lang), fetchCategories(lang), fetchSite(lang)]);
  const shelf = categories.find((c) => c.slug === (q.loai ?? q.type));
  const names = shelf ? products.filter((p) => categoryOf(p)?.id === shelf.id).map((p) => p.name) : [];
  // A stocked shelf is a page of its own for search; "in season", and an empty shelf, belong to the shop page
  const own = shelf && names.length > 0;
  const title = own ? (t.shop.shelfMeta[shelf.slug] ?? shelf.name) : t.shop.metaTitle;
  const description = own ? describe(lang, site, shelf.intro, `${names.slice(0, 4).join(", ")}.`) : describe(lang, site, t.shop.metaDescription);
  return {
    title,
    description,
    alternates: own ? shelfAlternates(lang, shelf.slug) : alternatesFor(lang, "/san-pham"),
    openGraph: { title, description, images: [defaultShareImage(lang)] },
  };
}

export default async function Shop({ params, searchParams }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = dict(lang);
  const q = await searchParams;
  const loai = q.loai ?? q.type;
  const [products, categories, site] = await Promise.all([fetchProducts(lang), fetchCategories(lang), fetchSite(lang)]);
  const month = saigonMonth();
  const current = categories.find((c) => c.slug === loai);
  const seasonOnly = loai === "mua-nay";
  const shown = seasonOnly
    ? products.filter((p) => inSeason(p.season, month))
    : current
      ? products.filter((p) => categoryOf(p)?.id === current.id)
      : products;
  // what is on sale first, sold-out last
  const sorted = (current ? shown : mixByCategory(shown)).sort((a, b) => Number(a.stock === "out") - Number(b.stock === "out"));

  const chips = [
    { slug: "", label: t.shop.all, count: products.length },
    { slug: "mua-nay", label: t.shop.seasonChip(month), count: products.filter((p) => inSeason(p.season, month)).length },
    ...categories.map((c) => ({ slug: c.slug, label: c.name, count: products.filter((p) => categoryOf(p)?.id === c.id).length })),
  ].filter((c) => c.count > 0 || c.slug === "");

  return (
    <div className="rs-wrap pb-[var(--rs-section)] pt-12 md:pt-16">
      {current && <JsonLd data={breadcrumbLd(lang, [[t.nav.shop, "/san-pham"], [current.name, `/san-pham?${shelfParam(lang)}=${current.slug}`]])} />}
      <header className="grid gap-6 pb-4 lg:grid-cols-[1fr_1fr] lg:items-end">
        <div>
          <p className="rs-eyebrow mb-4">{t.shop.eyebrow}</p>
          <h1 className="rs-display rs-h1">
            {seasonOnly ? (
              <>
                {t.shop.seasonTitle(month)[0]}
                {t.shop.seasonTitle(month)[1]}
              </>
            ) : current ? (
              <>
                {current.name}{" "}
                {current.nameFr && current.nameFr !== current.name && <span className="rs-italic text-[0.5em] text-[var(--rs-ink-faint)]">{current.nameFr}</span>}
              </>
            ) : (
              <>
                {t.shop.allTitle[0]}
                {t.shop.allTitle[1]}
              </>
            )}
          </h1>
        </div>
        <p className="rs-lead lg:justify-self-end lg:text-right">{current?.intro || t.shop.intro}</p>
      </header>

      <nav aria-label={t.shop.filter} className="-mx-[var(--rs-gutter)] overflow-x-auto px-[var(--rs-gutter)]">
        <ul className="flex gap-7 py-8">
          {chips.map((c) => {
            const on = (c.slug || undefined) === (loai || undefined);
            return (
              <li key={c.slug || "all"}>
                <Link
                  href={shelfHref(lang, c.slug || undefined)}
                  aria-current={on ? "page" : undefined}
                  className={`inline-flex items-center gap-2 whitespace-nowrap border-b py-1 text-[0.9375rem] transition-colors ${
                    on ? "border-[var(--rs-ink)] text-[var(--rs-ink)]" : "border-transparent text-[var(--rs-ink-soft)] hover:text-[var(--rs-ink)]"
                  }`}
                >
                  {c.label} <span className="tabular-nums opacity-60">{c.count}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {sorted.length ? (
        <div className="pt-4">
          <ProductGrid products={sorted} lang={lang} shopOpen={isShopOpen(site)} />
        </div>
      ) : (
        <div className="py-24 text-center">
          <p className="rs-display text-3xl">{t.shop.emptyTitle}</p>
          <p className="mt-3 text-[var(--rs-ink-soft)]">{t.shop.emptyText}</p>
          <Link href={shelfHref(lang)} className="rs-btn mt-8">{t.shop.seeAll}</Link>
        </div>
      )}
    </div>
  );
}

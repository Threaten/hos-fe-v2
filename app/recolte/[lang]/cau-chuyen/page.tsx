import type { Metadata } from "next";
import Link from "next/link";
import { resolveBackendMediaUrl } from "@/app/utils/media";
import { fetchProducts, fetchSite, isMedia } from "../../_lib/data";
import { saigonMonth, signed } from "../../_lib/format";
import Prose from "../../_components/Prose";
import LabelArt from "../../_components/LabelArt";
import SeasonCalendar from "../../_components/SeasonCalendar";
import { dict } from "../../_lib/dict";
import { isLang, shelfHref } from "../../_lib/i18n";
import { alternatesFor } from "../../_lib/seo";
import { notFound } from "next/navigation";

export const revalidate = 60;

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const t = dict(lang);
  return { title: t.story.metaTitle, description: t.story.metaDescription, alternates: alternatesFor(lang, "/cau-chuyen") };
}

export default async function Story({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = dict(lang);
  const [site, products] = await Promise.all([fetchSite(lang), fetchProducts(lang)]);
  const image = isMedia(site.storyImage) ? resolveBackendMediaUrl(site.storyImage) : "";
  const promises = site.promises ?? [];
  return (
    <>
      <section className="bg-[var(--rs-paper-2)]">
        <div className="rs-wrap py-14 md:py-20">
          <p className="rs-eyebrow mb-6">{t.story.eyebrow}</p>
          <h1 className="rs-display rs-h1 max-w-[16ch]">{site.storyTitle || t.homePage.storyTitle}</h1>
        </div>
      </section>
      <section className="rs-wrap pb-[var(--rs-section)] pt-12 md:pt-16">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
          {image ? (
            <div className="rs-tile aspect-[4/5] lg:sticky lg:top-24 lg:self-start">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image} alt="" className="absolute inset-0 h-full w-full object-cover" />
            </div>
          ) : (
            <LabelArt
              ipa={t.story.ipa}
              noun={t.story.noun}
              definition={t.story.definition}
              kicker={t.label.kicker}
              range={t.label.range}
              className="aspect-square lg:aspect-[4/5] lg:sticky lg:top-24 lg:self-start"
            />
          )}
          <div>
            <Prose
              value={site.story}
              className="text-[1.1875rem] leading-[1.8] [&>p:first-child]:first-letter:float-left [&>p:first-child]:first-letter:mr-3 [&>p:first-child]:first-letter:font-[family-name:var(--rs-display)] [&>p:first-child]:first-letter:[font-variation-settings:'wdth'_138,'XOPQ'_104,'YOPQ'_46] [&>p:first-child]:first-letter:text-[4.6rem] [&>p:first-child]:first-letter:leading-[0.85] [&>p:first-child]:first-letter:text-[var(--rs-ink)]"
            />
            {site.signature && <p className="rs-italic mt-8 text-xl text-[var(--rs-ink-soft)]">{signed(site.signature)}</p>}
            {promises.length > 0 && (
              <ul className="mt-12 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-10">
                {promises.map((p, i) => (
                  <li key={i} className="border-t border-[var(--rs-line)] pt-5">
                    <p className="rs-display text-xl">{p.title}</p>
                    {p.text && <p className="mt-2 text-[0.9375rem] text-[var(--rs-ink-soft)]">{p.text}</p>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      <section id="mua-vu" className="scroll-mt-24 border-t border-[var(--rs-line)] bg-[var(--rs-cream)] py-[var(--rs-section)]">
        <div className="rs-wrap">
          <div className="mb-8 grid gap-4 md:mb-12 lg:grid-cols-2 lg:items-end lg:gap-6">
            <div>
              <p className="rs-eyebrow mb-4">{t.story.calEyebrow}</p>
              <h2 className="rs-display rs-h2">
                {t.story.calTitle[0]}
                {t.story.calTitle[1]}
              </h2>
            </div>
            <p className="rs-lead">{t.story.calText(saigonMonth())}</p>
          </div>
          <SeasonCalendar products={products} lang={lang} />
          <Link href={shelfHref(lang, "mua-nay")} className="rs-btn mt-12">
            {t.story.calCta}
          </Link>
        </div>
      </section>
    </>
  );
}

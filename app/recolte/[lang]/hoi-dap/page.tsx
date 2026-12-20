import type { Metadata } from "next";
import { fetchSite } from "../../_lib/data";
import { vnd } from "../../_lib/format";
import Faq from "../../_components/Faq";
import { dict } from "../../_lib/dict";
import { isLang } from "../../_lib/i18n";
import { alternatesFor, faqLd } from "../../_lib/seo";
import { JsonLd } from "@/app/components/JsonLd";
import { paymentMethods } from "../../_lib/data";
import { notFound } from "next/navigation";

export const revalidate = 60;

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const t = dict(lang);
  return { title: t.faq.metaTitle, description: t.faq.metaDescription, alternates: alternatesFor(lang, "/hoi-dap") };
}

export default async function Questions({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = dict(lang);
  const site = await fetchSite(lang);
  const faq = site.faq ?? [];
  const facts = [
    [t.faq.fee, site.shippingFee ? vnd(site.shippingFee, lang) : t.checkout.free],
    [t.faq.freeFrom, site.freeShippingFrom ? vnd(site.freeShippingFrom, lang) : null],
    [t.faq.pickup, site.pickupAddress],
    [t.faq.payment, paymentMethods(site).map((m) => t.method[m].title).join(" · ")],
  ].filter(([, v]) => v) as [string, string][];

  return (
    <>
    {faq.length > 0 && <JsonLd data={faqLd(faq)} />}
    <div className="rs-wrap grid gap-14 pb-[var(--rs-section)] pt-14 md:pt-20 lg:grid-cols-[1fr_2fr] lg:gap-20">
      <div>
        <p className="rs-eyebrow mb-6">{t.faq.eyebrow}</p>
        <h1 className="rs-display rs-h2">
          {t.faq.title[0]}
          {t.faq.title[1]}
          {t.faq.title[2]}
        </h1>
        <dl className="mt-10 border-t border-[var(--rs-line)] text-[0.9375rem]">
          {facts.map(([k, v]) => (
            <div key={k} className="border-b border-[var(--rs-line)] py-4">
              <dt className="text-[var(--rs-ink-faint)]">{k}</dt>
              <dd className="mt-1">{v}</dd>
            </div>
          ))}
        </dl>
        {site.shippingNote && <p className="mt-6 text-[var(--rs-ink-soft)]">{site.shippingNote}</p>}
      </div>
      <div>{faq.length ? <Faq items={faq} /> : <p className="text-[var(--rs-ink-soft)]">{t.faq.none}</p>}</div>
    </div>
    </>
  );
}

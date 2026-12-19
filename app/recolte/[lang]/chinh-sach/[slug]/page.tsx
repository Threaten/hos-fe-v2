import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { fetchSite } from "../../../_lib/data";
import { dict } from "../../../_lib/dict";
import { href, isLang, type Lang } from "../../../_lib/i18n";
import { POLICY_SLUGS, isPolicy, policy, policyTitle } from "../../../_lib/policies";
import { alternatesFor } from "../../../_lib/seo";

export const revalidate = 300;

type Props = { params: Promise<{ lang: string; slug: string }> };

export function generateStaticParams() {
  return (["vi", "en"] as Lang[]).flatMap((lang) => POLICY_SLUGS.map((slug) => ({ lang, slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLang(lang) || !isPolicy(slug)) return {};
  return { title: policyTitle(slug, lang), alternates: alternatesFor(lang, `/chinh-sach/${slug}`) };
}

/** One shop policy, with the other three listed beside it */
export default async function PolicyPage({ params }: Props) {
  const { lang, slug } = await params;
  if (!isLang(lang) || !isPolicy(slug)) notFound();
  const t = dict(lang);
  const site = await fetchSite(lang);
  const p = policy(slug, site, lang);

  return (
    <div className="rs-wrap grid gap-12 pb-[var(--rs-section)] pt-14 md:pt-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-20">
      <aside className="order-last lg:order-none lg:sticky lg:top-28 lg:self-start">
        <p className="rs-eyebrow mb-5">{t.policies.eyebrow}</p>
        <nav aria-label={t.policies.eyebrow}>
          <ul className="border-t border-[var(--rs-line)]">
            {POLICY_SLUGS.map((s) => (
              <li key={s} className="border-b border-[var(--rs-line)]">
                <Link
                  href={href(lang, `/chinh-sach/${s}`)}
                  aria-current={s === slug ? "page" : undefined}
                  className={`flex items-center justify-between py-3.5 text-[0.9375rem] transition-colors ${
                    s === slug ? "text-[var(--rs-ink)]" : "text-[var(--rs-ink-soft)] hover:text-[var(--rs-ink)]"
                  }`}
                >
                  {policyTitle(s, lang)}
                  {s === slug && <span className="rs-swatch !h-1.5 !w-1.5" aria-hidden />}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <Link href={href(lang, "/hoi-dap")} className="rs-link mt-6 inline-block text-[0.9375rem]">
          {t.policies.faq}
        </Link>
      </aside>

      <article className="max-w-[42rem]">
        <h1 className="rs-display rs-h1">{p.title}</h1>
        <p className="rs-lead mt-6">{p.intro}</p>
        <div className="mt-12 border-t border-[var(--rs-ink)]">
          {p.sections.map((s) => (
            <section key={s.heading} className="grid gap-3 border-b border-[var(--rs-line)] py-7 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-8">
              <h2 className="rs-display text-[1.25rem] leading-snug">{s.heading}</h2>
              <div className="space-y-2 text-[var(--rs-ink-soft)]">
                {s.body.length > 1 && s.body.every((b) => b.length < 90) ? (
                  <ul className="space-y-2">
                    {s.body.map((b) => (
                      <li key={b} className="flex gap-3">
                        <span className="mt-[0.7em] h-px w-3 shrink-0 bg-[var(--rs-ink-faint)]" aria-hidden />
                        {b}
                      </li>
                    ))}
                  </ul>
                ) : (
                  s.body.map((b) => <p key={b}>{b}</p>)
                )}
              </div>
            </section>
          ))}
        </div>
      </article>
    </div>
  );
}

import RichTextRenderer from "@/app/components/RichTextRenderer";
import { tidyBreaks } from "@/app/utils/keepNames";
import { articleDate } from "@/app/utils/articles";
import { format, type Lang } from "@/app/i18n/translate";
import type { CompanyInfo, LegalKind, LegalText, PrivacyText } from "@/app/utils/privacy";
import DataRequestForm from "./DataRequestForm";

type Body = React.ComponentProps<typeof RichTextRenderer>["data"];

/**
 * A legal page as written in the CMS: the privacy policy (/privacy, /vi/chinh-sach-bao-mat), with
 * the form for data requests, or the terms of use (/terms, /vi/dieu-khoan-su-dung). Both end with
 * the company's registered details.
 */
export default function LegalView({
  kind,
  text,
  lang,
  company,
  branchId,
}: {
  kind: LegalKind;
  text: LegalText | PrivacyText;
  lang: Lang;
  company: CompanyInfo | null;
  branchId: string;
}) {
  const t = (key: string, values?: Record<string, string>) => format(key, values, lang);
  const body = text.body && typeof text.body === "object" ? (text.body as Body) : null;
  const requestForm = kind === "privacy" ? (text as PrivacyText).requestForm : null;
  const companyRows = company
    ? ([
        [t("Company name"), company.legalName],
        [t("Tax code"), company.taxCode],
        [t("Legal representative"), company.representative],
        [t("Registered address"), company.address],
        [t("Phone"), company.phone],
        [t("Email"), company.email],
      ].filter(([, value]) => value?.trim()) as [string, string][])
    : [];
  return (
    <article lang={lang}>
      <header className="hs-shell pt-8 md:pt-12 pb-8 md:pb-12">
        <div className="hs-main">
          <h1 className="hs-display max-w-[22ch] animate-rise" style={{ color: "var(--pen)" }}>
            {tidyBreaks(text.title ?? "")}
          </h1>
          {text.updatedOn && (
            <p className="hs-label mt-6 animate-rise">
              <time dateTime={text.updatedOn}>{t("Last updated {date}", { date: articleDate(text.updatedOn, lang) })}</time>
            </p>
          )}
          {text.summary?.trim() && <p className="hs-lead mt-6 animate-rise">{text.summary}</p>}
        </div>
      </header>
      {body && (
        <div className="hs-shell">
          <div className="hs-main">
            <RichTextRenderer data={body} className="cms-text max-w-[60ch] [&>*:first-child]:mt-0" />
          </div>
        </div>
      )}
      {companyRows.length > 0 && (
        <section className="hs-shell pt-[var(--section)]" aria-labelledby="company-details">
          <div className="hs-main">
            <h2 id="company-details" className="hs-title">
              {t("Company")}
            </h2>
            <dl className="mt-6 grid grid-cols-1 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] gap-x-8 gap-y-3 max-w-[60ch]">
              {companyRows.map(([label, value]) => (
                <div key={label} className="contents">
                  <dt className="hs-label pt-1">{label}</dt>
                  <dd className="hs-meta">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      )}
      {requestForm?.title?.trim() && <DataRequestForm text={requestForm} lang={lang} branchId={branchId} />}
      <div className="pb-[var(--section)]" />
    </article>
  );
}

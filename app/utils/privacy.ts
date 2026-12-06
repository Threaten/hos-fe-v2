import { API_URL } from "@/app/utils/constants";
import type { CmsRichText } from "@/app/components/CmsText";
import type { Lang } from "@/app/i18n/translate";

/**
 * The legal pages (CMS: Legal pages), one version per language:
 * - privacy policy: /privacy and /vi/chinh-sach-bao-mat, with the data request form;
 * - terms of use: /terms and /vi/dieu-khoan-su-dung;
 * - the company's legal details, shown on both and in the footer;
 * - the consent line above the booking and contact buttons.
 */
export interface LegalText {
  title?: string | null;
  summary?: string | null;
  body?: CmsRichText | null;
  updatedOn?: string | null;
}

export interface RequestFormText {
  title?: string | null;
  intro?: string | null;
  nameLabel?: string | null;
  phoneLabel?: string | null;
  emailLabel?: string | null;
  typeLabel?: string | null;
  detailsLabel?: string | null;
  types?: Partial<Record<"access" | "correct" | "delete" | "withdraw" | "other", string | null>> | null;
  submitLabel?: string | null;
  successText?: string | null;
}

export interface PrivacyText extends LegalText {
  consent?: string | null;
  requestForm?: RequestFormText | null;
}

export interface CompanyInfo {
  legalName?: string | null;
  taxCode?: string | null;
  representative?: string | null;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
}

export interface LegalPages {
  en?: PrivacyText | null;
  vi?: PrivacyText | null;
  termsEn?: LegalText | null;
  termsVi?: LegalText | null;
  company?: CompanyInfo | null;
}
/** Older name kept for callers */
export type PrivacyPolicy = LegalPages;

export type LegalKind = "privacy" | "terms";

/** What the footer and the forms need, per language */
export interface LegalLinks {
  privacy: Partial<Record<Lang, { title: string; consent: string }>>;
  terms: Partial<Record<Lang, { title: string }>>;
  company: CompanyInfo | null;
}
export type PrivacyLinks = LegalLinks;

const PATHS: Record<LegalKind, Record<Lang, string>> = {
  privacy: { en: "privacy", vi: "vi/chinh-sach-bao-mat" },
  terms: { en: "terms", vi: "vi/dieu-khoan-su-dung" },
};
export const PRIVACY_PATH = PATHS.privacy;
export const legalPath = (kind: LegalKind, lang: Lang) => `/${PATHS[kind][lang]}`;
export const privacyPath = (lang: Lang) => legalPath("privacy", lang);

/** Which legal page and language an address is, or null */
export function parseLegalPath(slug: string[]): { kind: LegalKind; lang: Lang } | null {
  const path = slug.join("/");
  for (const kind of ["privacy", "terms"] as const) {
    for (const lang of ["en", "vi"] as const) if (PATHS[kind][lang] === path) return { kind, lang };
  }
  return null;
}

export async function fetchLegalServer(): Promise<LegalPages | null> {
  try {
    const res = await fetch(`${API_URL}/api/globals/privacy-policy?depth=0`, { next: { revalidate: 60 } });
    if (!res.ok) return null;
    return (await res.json()) as LegalPages;
  } catch {
    return null;
  }
}
export const fetchPrivacyServer = fetchLegalServer;

const written = <T extends LegalText>(text: T | null | undefined): T | null =>
  text?.title?.trim() && text.body ? text : null;

/** A legal page in a language, only when it has a heading and text to show */
export function legalIn(pages: LegalPages | null, kind: LegalKind, lang: Lang): PrivacyText | LegalText | null {
  if (kind === "privacy") return written(pages?.[lang]);
  return written(lang === "vi" ? pages?.termsVi : pages?.termsEn);
}
export const privacyIn = (pages: LegalPages | null, lang: Lang): PrivacyText | null => written(pages?.[lang]);

/** The company block shows once it has at least a name */
export const companyOf = (pages: LegalPages | null): CompanyInfo | null =>
  pages?.company?.legalName?.trim() ? pages.company : null;

export function legalLinks(pages: LegalPages | null): LegalLinks {
  const out: LegalLinks = { privacy: {}, terms: {}, company: companyOf(pages) };
  for (const lang of ["en", "vi"] as const) {
    const p = privacyIn(pages, lang);
    if (p) out.privacy[lang] = { title: p.title!.trim(), consent: p.consent?.trim() ?? "" };
    const t = legalIn(pages, "terms", lang);
    if (t) out.terms[lang] = { title: t.title!.trim() };
  }
  return out;
}
export const privacyLinks = legalLinks;

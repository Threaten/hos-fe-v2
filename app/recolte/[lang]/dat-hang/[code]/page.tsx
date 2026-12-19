import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fetchSite } from "../../../_lib/data";
import { dict } from "../../../_lib/dict";
import { isLang } from "../../../_lib/i18n";
import Thanks from "./Thanks";

type Props = { params: Promise<{ code: string; lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  return isLang(lang) ? { title: dict(lang).thanks.metaTitle, robots: { index: false } } : {};
}

export default async function OrderPlaced({ params }: Props) {
  const { code, lang } = await params;
  if (!isLang(lang)) notFound();
  const site = await fetchSite(lang);
  return (
    <Thanks
      code={decodeURIComponent(code).toUpperCase().slice(0, 12)}
      bank={site.bank?.accountNumber ? { bankId: site.bank.bankId ?? "", accountNumber: site.bank.accountNumber, accountName: site.bank.accountName ?? "" } : null}
      contact={{ phone: site.phone ?? null, zalo: site.zalo ?? null }}
    />
  );
}

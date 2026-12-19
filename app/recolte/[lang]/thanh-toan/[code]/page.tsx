import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { dict } from "../../../_lib/dict";
import { isLang } from "../../../_lib/i18n";
import Gateway from "./Gateway";

type Props = { params: Promise<{ code: string; lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  return isLang(lang) ? { title: dict(lang).pay.metaTitle, robots: { index: false } } : {};
}

export default async function PayPage({ params }: Props) {
  const { code, lang } = await params;
  if (!isLang(lang)) notFound();
  return <Gateway code={decodeURIComponent(code).toUpperCase().slice(0, 12)} />;
}

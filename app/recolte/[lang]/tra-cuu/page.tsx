import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { dict } from "../../_lib/dict";
import { isLang } from "../../_lib/i18n";
import { alternatesFor } from "../../_lib/seo";
import Track from "./Track";

type Props = { params: Promise<{ lang: string }>; searchParams: Promise<{ code?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const t = dict(lang);
  return { title: t.track.metaTitle, description: t.track.metaDescription, alternates: alternatesFor(lang, "/tra-cuu"), robots: { index: false } };
}

export default async function TrackPage({ params, searchParams }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const { code } = await searchParams;
  return <Track initialCode={(code ?? "").toUpperCase().slice(0, 12)} />;
}

import type { Metadata } from "next";
import { Inter, Roboto_Flex } from "next/font/google";
import "../recolte.css";
import { CartProvider } from "../_components/Cart";
import Header from "../_components/Header";
import Footer from "../_components/Footer";
import ComingSoon from "../_components/ComingSoon";
import { LangProvider, ShopOpenProvider } from "../_components/Lang";
import { RECOLTE_URL, fetchSite, isMedia, isShopOpen } from "../_lib/data";
import { fetchBranches } from "../_lib/branches";
import { dict } from "../_lib/dict";
import { LANGS, isLang } from "../_lib/i18n";
import { alternatesFor, defaultShareImage, describe } from "../_lib/seo";
import { notFound } from "next/navigation";
import { resolveBackendMediaUrl } from "@/app/utils/media";

/**
 * Bonne Saison: bonnesaison.houseofsenses.vn (middleware rewrites the subdomain to /recolte/vi,
 * and bonnesaison.houseofsenses.vn/en/… to /recolte/en/…).
 * A shop of its own, not a branch: its own type, colours, header, basket and footer.
 */
/* Text and small print */
const inter = Inter({
  subsets: ["latin", "latin-ext", "vietnamese"],
  style: ["normal", "italic"],
  variable: "--font-inter",
  display: "swap",
});

/* Headlines: its width and stroke axes let it take the logo's proportions, Vietnamese marks included (.rs-display) */
const display = Roboto_Flex({
  subsets: ["latin", "vietnamese"],
  axes: ["wdth", "XOPQ", "YOPQ"],
  variable: "--font-display",
  display: "swap",
});

type Props = { params: Promise<{ lang: string }> };

export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const site = await fetchSite(lang);
  const t = dict(lang);
  const title = site.metaTitle || (lang === "en" ? "Bonne Saison · Seasonal jams, sauces and syrups" : "Bonne Saison · Mứt, xốt và siro theo mùa");
  const description = describe(lang, site, site.metaDescription || t.footer.about);
  const image = isMedia(site.shareImage) ? resolveBackendMediaUrl(site.shareImage) : "";
  return {
    metadataBase: new URL(RECOLTE_URL),
    title: { absolute: title, template: "%s · Bonne Saison" },
    description,
    applicationName: "Bonne Saison",
    alternates: alternatesFor(lang, "/"),
    openGraph: { siteName: "Bonne Saison", locale: t.locale, type: "website", title, description, images: [image || defaultShareImage(lang)] },
    twitter: { card: "summary_large_image" },
    icons: { icon: "/recolte-icon.svg" },
  };
}

export default async function RecolteLayout({ children, params }: { children: React.ReactNode } & Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const [site, branches] = await Promise.all([fetchSite(lang), fetchBranches(lang)]);
  const t = dict(lang);
  const shopOpen = isShopOpen(site);
  const announcement = site.announcement?.enabled !== false ? site.announcement?.message : null;
  return (
    <div className={`rs ${inter.variable} ${display.variable}`} lang={lang}>
      <LangProvider lang={lang}>
        <ShopOpenProvider open={shopOpen}>
        <CartProvider>
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-[var(--rs-cream)] focus:px-4 focus:py-2">
            {t.skip}
          </a>
          <Header announcement={announcement} branches={branches} />
          <main id="main" className="flex-1">
            {children}
          </main>
          <Footer site={site} lang={lang} branches={branches} />
          {!shopOpen && <ComingSoon />}
        </CartProvider>
        </ShopOpenProvider>
      </LangProvider>
    </div>
  );
}

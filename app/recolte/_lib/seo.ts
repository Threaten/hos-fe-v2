import { RECOLTE_URL, isShopOpen, type RecolteSite } from "./data";
import { dict } from "./dict";
import { href, shelfHref, type Lang } from "./i18n";

/** canonical + hreflang for a page, from its folder path ("/san-pham/x") */
export function alternatesFor(lang: Lang, path: string) {
  return {
    canonical: href(lang, path),
    languages: { vi: `${RECOLTE_URL}${href("vi", path)}`, en: `${RECOLTE_URL}${href("en", path)}`, "x-default": `${RECOLTE_URL}${href("vi", path)}` },
  };
}

/** The same for one shelf, whose address carries a query (?loai=mut, ?type=mut in English) */
export function shelfAlternates(lang: Lang, slug: string) {
  const url = (l: Lang) => `${RECOLTE_URL}${shelfHref(l, slug)}`;
  return { canonical: url(lang), languages: { vi: url("vi"), en: url("en"), "x-default": url("vi") } };
}

/**
 * A search description from real copy: sentences are added while they fit in what Google shows
 * (about 160 characters). Until the shop opens it starts by saying so.
 */
export function describe(lang: Lang, site: RecolteSite, ...texts: (string | null | undefined)[]) {
  const MAX = 160;
  let out = isShopOpen(site) ? "" : dict(lang).comingSoon.metaNote;
  const sentences = texts.flatMap((t) => (t ?? "").replace(/\s+/g, " ").trim().match(/[^.!?]+(?:[.!?]+|$)/g) ?? []).map((s) => s.trim());
  let added = false;
  for (const s of sentences) {
    const next = `${out} ${/[.!?]$/.test(s) ? s : `${s}.`}`.trim();
    if (next.length <= MAX) out = next;
    else if (!added) return `${next.slice(0, MAX - 1).replace(/[\s,;:]+\S*$/, "")}…`;
    else break;
    added = true;
  }
  return out;
}

/** What Google is told about buying a product: nothing can be bought before the shop opens */
export const availability = (site: RecolteSite, stock?: string | null) =>
  `https://schema.org/${!isShopOpen(site) || stock === "out" ? "OutOfStock" : stock === "preorder" ? "PreOrder" : "InStock"}`;

/**
 * The picture a link shows on Zalo, Facebook or Messenger when the CMS has none
 * (public/bonne-saison/share-*.png, 1200×630). A page that sets its own openGraph must pass this
 * again: Next replaces the layout's openGraph, it does not merge it.
 */
export const defaultShareImage = (lang: Lang) => ({
  url: `${RECOLTE_URL}/bonne-saison/share-${lang}.png`,
  width: 1200,
  height: 630,
  alt: lang === "en" ? "Bonne Saison, seasonal jams, sauces and syrups" : "Bonne Saison, mứt, xốt và siro theo mùa",
});

export const LOGO_URL = `${RECOLTE_URL}/bonne-saison/logo.png`;
const ORG_ID = `${RECOLTE_URL}/#organization`;

/** Who sells: the brand, part of House of Senses, with whatever contact details the CMS has */
export function organizationLd(site: RecolteSite, lang: Lang) {
  const sameAs = [site.instagram, site.facebook].filter((u): u is string => !!u && /^https?:\/\//.test(u));
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": ORG_ID,
        name: "Bonne Saison",
        url: RECOLTE_URL,
        logo: LOGO_URL,
        description: lang === "en" ? "Seasonal jams, sauces and syrups cooked in small batches by House of Senses." : "Mứt, xốt và siro theo mùa, nấu từng mẻ nhỏ trong bếp House of Senses.",
        parentOrganization: { "@type": "Organization", name: "House of Senses", url: "https://houseofsenses.vn" },
        ...(site.pickupAddress ? { address: { "@type": "PostalAddress", streetAddress: site.pickupAddress, addressLocality: "Hồ Chí Minh", addressCountry: "VN" } } : {}),
        ...(site.phone || site.email
          ? { contactPoint: { "@type": "ContactPoint", contactType: "customer service", ...(site.phone ? { telephone: site.phone } : {}), ...(site.email ? { email: site.email } : {}), availableLanguage: ["vi", "en"] } }
          : {}),
        ...(sameAs.length ? { sameAs } : {}),
      },
      {
        "@type": "WebSite",
        "@id": `${RECOLTE_URL}/#website`,
        name: "Bonne Saison",
        url: `${RECOLTE_URL}${href(lang, "/")}`,
        inLanguage: lang,
        publisher: { "@id": ORG_ID },
      },
    ],
  };
}

/**
 * What Google's merchant listings ask of every offer besides the price: who sells it, what
 * delivery costs and takes, and the returns policy (a faulty jar is replaced or refunded within
 * 48 hours of delivery: chinh-sach/doi-tra).
 */
export function offerTerms(site: RecolteSite, lang: Lang, price: number) {
  const free = site.freeShippingFrom && price >= site.freeShippingFrom;
  return {
    seller: { "@id": ORG_ID },
    shippingDetails: {
      "@type": "OfferShippingDetails",
      shippingRate: { "@type": "MonetaryAmount", value: free ? 0 : site.shippingFee ?? 0, currency: "VND" },
      shippingDestination: { "@type": "DefinedRegion", addressCountry: "VN" },
      deliveryTime: {
        "@type": "ShippingDeliveryTime",
        handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 1, unitCode: "DAY" },
        transitTime: { "@type": "QuantitativeValue", minValue: 1, maxValue: 5, unitCode: "DAY" },
      },
    },
    hasMerchantReturnPolicy: {
      "@type": "MerchantReturnPolicy",
      applicableCountry: "VN",
      returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
      merchantReturnDays: 2,
      returnFees: "https://schema.org/FreeReturn",
      merchantReturnLink: `${RECOLTE_URL}${href(lang, "/chinh-sach/doi-tra")}`,
    },
  };
}

/** Breadcrumbs for search results: [name, folder path] from the shop down */
export function breadcrumbLd(lang: Lang, trail: [string, string][]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${RECOLTE_URL}${href(lang, path)}` })),
  };
}

/** The FAQ page's questions as FAQPage data (answers as plain text) */
export function faqLd(items: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((q) => ({ "@type": "Question", name: q.question, acceptedAnswer: { "@type": "Answer", text: q.answer } })),
  };
}

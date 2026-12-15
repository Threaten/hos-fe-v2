import { siteIcons } from "@/app/utils/siteIcon";
import type { Metadata } from "next";
import type { Tenant } from "@/api/queries";
import type { Lang } from "@/app/i18n/translate";
import { getTenantBaseUrl } from "@/app/utils/seo";
import { resolveBackendMediaUrl } from "@/app/utils/media";
import { plainText } from "@/app/components/CmsText";

/**
 * The shop downstairs (owner 2026-12-15: The Butter Club, the bakery under Red Bistro): a landing
 * page on the branch site, /<slug> in English and /vi/<slug> in Vietnamese, with its bakes (CMS
 * "Our bakes") and photos. Nothing is copied from its social accounts.
 */

export { parseShopPath, shopOf, shopPath } from "./shopPaths";
import { shopOf, shopPath } from "./shopPaths";

const clamp = (text: string, max = 160) => (text.length > max ? `${text.slice(0, max - 1).replace(/\s+\S*$/, "")}…` : text);

export function buildShopMetadata(tenant: Tenant, lang: Lang): Metadata {
  const shop = shopOf(tenant)!;
  const base = getTenantBaseUrl(tenant.domain);
  const vi = lang === "vi";
  const kind = (vi ? shop.kindVi : shop.kind) || (vi ? "Tiệm bánh dưới lầu" : "The bakery downstairs");
  const title =
    (vi ? shop.metaTitleVi : shop.metaTitle) ||
    (vi ? `${shop.name}: ${kind.toLowerCase()} Red Bistro, Quận 3` : `${shop.name}: ${kind.toLowerCase()} at Red Bistro, District 3`);
  const intro = plainText(vi ? shop.introVi : shop.intro).replace(/\s+/g, " ").trim();
  const description = clamp(
    (vi ? shop.metaDescriptionVi : shop.metaDescription) ||
      intro ||
      (vi
        ? `${shop.name}, ${kind.toLowerCase()} ở ${tenant.address ?? "Quận 3"}. Bánh làm mỗi ngày, mỗi ngày mỗi khác.`
        : `${shop.name}, ${kind.toLowerCase()} at ${tenant.address ?? "District 3"}. Baked every day, different every day.`),
  );
  const url = `${base}${shopPath(shop, lang)}`;
  const image = resolveBackendMediaUrl(shop.photos?.[0]);
  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical: url,
      languages: tenant.vi?.enabled
        ? { en: `${base}${shopPath(shop, "en")}`, vi: `${base}${shopPath(shop, "vi")}`, "x-default": `${base}${shopPath(shop, "en")}` }
        : undefined,
    },
    openGraph: { title, description, url, type: "website", ...(image ? { images: [{ url: image, alt: shop.name }] } : {}) },
    // The shop's own logo in the browser tab
    ...(siteIcons(shop.logo, { shop: true }) ? { icons: siteIcons(shop.logo, { shop: true }) } : {}),
  };
}

/** Structured data: a bakery inside the restaurant's building, at its address */
export function buildShopJsonLd(tenant: Tenant, lang: Lang): object {
  const shop = shopOf(tenant)!;
  const base = getTenantBaseUrl(tenant.domain);
  const sameAs = [shop.threads, shop.instagram].filter((u): u is string => Boolean(u && /^https:\/\//.test(u)));
  const image = (shop.photos ?? []).map((p) => resolveBackendMediaUrl(p)).filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@type": "Bakery",
    "@id": `${base}${shopPath(shop, "en")}#shop`,
    name: shop.name,
    url: `${base}${shopPath(shop, lang)}`,
    ...(tenant.address ? { address: { "@type": "PostalAddress", streetAddress: tenant.address, addressCountry: "VN" } } : {}),
    ...(image.length ? { image } : {}),
    ...(sameAs.length ? { sameAs } : {}),
    containedInPlace: { "@type": "Restaurant", name: tenant.name, url: `${base}/` },
  };
}

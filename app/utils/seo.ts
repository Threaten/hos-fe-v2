import { plainText } from "@/app/components/CmsText";
import type { Metadata } from "next";
import type { Tenant } from "@/api/queries";
import { resolveBackendMediaUrl } from "@/app/utils/media";
import { parseOpeningHours } from "@/app/utils/openingStatus";
import { format, translate, translateDeep, type Lang } from "@/app/i18n/translate";
import { pagePath, TRANSLATED_PAGES, type PageKey } from "@/app/i18n/pages";
import { articlePath, coverOf, translationOf, type Article } from "@/app/utils/articles";
import { legalPath, type LegalKind, type LegalText } from "@/app/utils/privacy";
import {
  SITE_URL,
  displayName,
  tenantSiteUrl,
  type TenantSummary,
} from "@/app/utils/tenantServer";

/*
 * SEO for houseofsenses.vn (the group) and {branch}.houseofsenses.vn (each
 * restaurant). Google picks sitelinks itself; what we control is giving every
 * page a distinct, descriptive title and description, a canonical URL, and
 * structured data that ties the branches to the group.
 */

const ORGANIZATION_ID = `${SITE_URL}/#organization`;
const DEFAULT_IMAGE = `${SITE_URL}/media/IMG_0050.JPG`;

/** Branch base URL; local subdomains in development so links stay testable */
export function getTenantBaseUrl(domain: string): string {
  if (process.env.NODE_ENV === "development") {
    return `http://${domain}.localhost:3001`;
  }
  return tenantSiteUrl(domain);
}

interface PageInfo {
  /** Title shown in search results and used by Google for the sitelink label */
  label: string;
  description: (name: string, city: string) => string;
  noIndex?: boolean;
}

/** Every indexable branch page, keyed by path */
export const TENANT_PAGES: Record<string, PageInfo> = {
  menu: {
    label: "Menu",
    description: (n, c) =>
      `See the ${n} menu: dishes, drinks and set menus served at our restaurant in ${c}.`,
  },
  reservation: {
    label: "Book a Table",
    description: (n, c) =>
      `Book a table at ${n} in ${c}. Choose a date, time and party size online and we'll confirm your reservation.`,
  },
  about: {
    label: "About",
    description: (n) =>
      `The story behind ${n}: the room, the kitchen and the people who make every visit feel unhurried.`,
  },
  contact: {
    label: "Contact",
    description: (n, c) =>
      `Contact ${n} in ${c}: address, phone, email, opening hours and directions.`,
  },
  gallery: {
    label: "Gallery",
    description: (n) => `Photos of ${n}: the dining room, dishes and evenings at the table.`,
  },
  "lucky-wheel": {
    label: "Lucky Wheel",
    description: (n) => `Spin the ${n} lucky wheel.`,
    // A promotion, not something people search for
    noIndex: true,
  },
  voucher: {
    label: "Voucher",
    description: (n) => `A ${n} voucher. Show it to our team to use it.`,
    // Personal links; never in search results or the sitemap
    noIndex: true,
  },
};

/** The same pages in Vietnamese, at their own addresses (app/i18n/pages.ts) */
const TENANT_PAGES_VI: Partial<Record<PageKey, { label: string; description: (name: string) => string }>> = {
  reservation: {
    label: "Đặt bàn",
    description: (n) => `Đặt bàn tại ${n}, Quận 3, TP.HCM: chọn ngày, giờ và số khách ngay trên website.`,
  },
  about: {
    label: "Giới thiệu",
    description: (n) => `Câu chuyện của ${n}: không gian, căn bếp và những con người làm nên mỗi bữa tối thong thả.`,
  },
  contact: {
    label: "Liên hệ",
    description: (n) => `Liên hệ ${n}: địa chỉ, số điện thoại, email, giờ mở cửa và đường đi.`,
  },
  gallery: {
    label: "Hình ảnh",
    description: (n) => `Hình ảnh ${n}: phòng ăn, món ăn và những buổi tối bên bàn.`,
  },
  menu: {
    label: "Thực đơn",
    description: (n) => `Thực đơn ${n}, Quận 3, TP.HCM: món ăn, đồ uống và set menu, kèm giá, xem ngay trên website.`,
  },
};

/** The English and Vietnamese addresses of a page, for hreflang, when the branch's Vietnamese pages are on */
function pageAlternates(tenant: Tenant, baseUrl: string, key: PageKey) {
  if (!hasVietnamesePage(tenant) || !TRANSLATED_PAGES.includes(key)) return undefined;
  const en = `${baseUrl}${pagePath(key, "en")}`;
  return { en, vi: `${baseUrl}${pagePath(key, "vi")}`, "x-default": en };
}

function cityOf(address?: string): string {
  if (address && /h[oồ] ch[ií] minh|hcmc|s[aà]i g[oò]n/i.test(address)) {
    return "Ho Chi Minh City";
  }
  return "Vietnam";
}

/**
 * Photos of the restaurant for its structured data: Google shows these in results, so real
 * photos (the first of each photo set: the room, the dishes, the table), then the share image.
 */
function restaurantImages(tenant: Tenant): string[] {
  const photos = (tenant.photoSets ?? [])
    .map((set) => resolveBackendMediaUrl(set.photos?.find((p) => typeof p === "object") as Parameters<typeof resolveBackendMediaUrl>[0]))
    .filter(Boolean);
  return [...new Set([...photos, tenantImage(tenant)])].slice(0, 5);
}

function tenantImage(tenant: Tenant): string {
  return (
    resolveBackendMediaUrl(tenant.meta?.image) ||
    resolveBackendMediaUrl(tenant.photoSets?.[0]?.photos?.[0]) ||
    resolveBackendMediaUrl(tenant.aboutusHero) ||
    DEFAULT_IMAGE
  );
}

/**
 * A Vietnamese number as Google prefers it in structured data: "0795 077 886" -> "+84795077886".
 * Anything that is not a plain local number is left as typed.
 */
function internationalPhone(phone: string): string {
  const digits = phone.replace(/[\s.()-]/g, "");
  if (/^\+\d{8,15}$/.test(digits)) return digits;
  if (/^0\d{8,10}$/.test(digits)) return `+84${digits.slice(1)}`;
  if (/^84\d{8,10}$/.test(digits)) return `+${digits}`;
  return phone;
}

/** Collapse stray spaces typed into CMS titles ("Red Bistro  |  Restaurant") */
function tidy(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/** Language of the site's text; Open Graph should say the same as <html lang> */
const LOCALE = "en_US";
const ALTERNATE_LOCALE = "vi_VN";

/** Keep descriptions inside the ~160 characters Google shows */
function clamp(text: string, max = 160): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

function tenantHomeDescription(tenant: Tenant, name: string, city: string): string {
  return (
    tenant.meta?.description ||
    tenant.heroDescription ||
    `${name} is a House of Senses restaurant in ${city}. See the menu, opening hours and book a table online.`
  );
}

/** The Vietnamese page (/vi) is live for this branch */
export function hasVietnamesePage(tenant: Pick<Tenant, "vi">): boolean {
  return !!tenant.vi?.enabled;
}

/** English home and its Vietnamese version point at each other (hreflang) */
function languageAlternates(tenant: Tenant, baseUrl: string) {
  return hasVietnamesePage(tenant)
    ? { "en": `${baseUrl}/`, "vi": `${baseUrl}/vi`, "x-default": `${baseUrl}/` }
    : undefined;
}

/** The Vietnamese of a CMS text, or null while it has no translation yet */
function translated(text?: string | null): string | null {
  if (!text?.trim()) return null;
  const out = translate(text);
  return out !== text ? out : null;
}

/** Metadata for the home page in Vietnamese (/vi): the home page's search title and description, translated */
function buildVietnameseMetadata(tenant: Tenant, name: string, baseUrl: string): Metadata {
  const vi = tenant.vi ?? {};
  const title = tidy(translated(tenant.meta?.title) || vi.metaTitle || `${name} | Nhà hàng Quận 3, TP.HCM`);
  const description = clamp(
    translated(tenant.meta?.description) || vi.metaDescription || `${name}: thực đơn, giờ mở cửa và đặt bàn trực tuyến.`,
  );
  const url = `${baseUrl}/vi`;
  const image = tenantImage(tenant);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url, languages: languageAlternates(tenant, baseUrl) },
    openGraph: {
      title,
      description,
      url,
      siteName: name,
      locale: "vi_VN",
      alternateLocale: LOCALE,
      type: "website",
      images: [{ url: image, alt: name }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
    robots: hasVietnamesePage(tenant)
      ? { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } }
      : { index: false, follow: true },
  };
}

/**
 * Metadata for a Vietnamese page (/vi/gioi-thieu, /vi/lien-he, /vi/hinh-anh, /vi/dat-ban):
 * the page's search title and description from the CMS, translated (vi.json), or written in Vietnamese
 */
function buildVietnamesePageMetadata(tenant: Tenant, key: PageKey, name: string, baseUrl: string): Metadata {
  const info = TENANT_PAGES_VI[key]!;
  const override = tenant.meta?.pages?.[key as keyof NonNullable<NonNullable<Tenant["meta"]>["pages"]>];
  const title = tidy(translated(override?.title) || `${info.label} | ${name}`);
  const description = clamp(translated(override?.description) || info.description(name));
  const url = `${baseUrl}${pagePath(key, "vi")}`;
  const image = tenantImage(tenant);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url, languages: pageAlternates(tenant, baseUrl, key) },
    openGraph: { title, description, url, siteName: name, locale: "vi_VN", alternateLocale: LOCALE, type: "website", images: [{ url: image, alt: name }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
    robots: hasVietnamesePage(tenant)
      ? { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } }
      : { index: false, follow: true },
  };
}

/** Metadata for a branch page ("" = home, "vi", or a key of TENANT_PAGES) */
export function buildTenantMetadata(tenant: Tenant, path = "", lang: Lang = "en"): Metadata {
  const name = displayName(tenant.name);
  const city = cityOf(tenant.address);
  const baseUrl = getTenantBaseUrl(tenant.domain);
  if (path === "vi") return buildVietnameseMetadata(tenant, name, baseUrl);
  if (lang === "vi" && TENANT_PAGES_VI[path as PageKey]) return buildVietnamesePageMetadata(tenant, path as PageKey, name, baseUrl);
  const page = path ? TENANT_PAGES[path] : undefined;

  // Each page gets its own title. The CMS can override any of them (SEO tab: home page
  // fields, and "Other pages" for the rest); otherwise one is written from the name and city.
  const override = page ? tenant.meta?.pages?.[path as keyof NonNullable<NonNullable<Tenant["meta"]>["pages"]>] : null;
  const title = tidy(
    page
      ? override?.title || `${page.label} | ${name}`
      : tenant.meta?.title || `${name} | House of Senses`,
  );
  const description = clamp(
    page
      ? override?.description || page.description(name, city)
      : tenantHomeDescription(tenant, name, city),
  );
  const url = page ? `${baseUrl}/${path}` : `${baseUrl}/`;
  const image = tenantImage(tenant);

  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical: url,
      languages: page ? pageAlternates(tenant, baseUrl, path as PageKey) : languageAlternates(tenant, baseUrl),
    },
    openGraph: {
      title,
      description,
      url,
      siteName: name,
      locale: LOCALE,
      alternateLocale: ALTERNATE_LOCALE,
      type: "website",
      images: [{ url: image, alt: name }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
    robots: page?.noIndex
      ? { index: false, follow: true }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
            "max-video-preview": -1,
          },
        },
  };
}

function hasRealCoordinates(tenant: Tenant): boolean {
  const lat = tenant.location?.latitude;
  const lng = tenant.location?.longitude;
  // 0,0 is the CMS default, not a real location
  return lat != null && lng != null && !(lat === 0 && lng === 0);
}

function normalizeSocial(value: string | undefined, base: string): string | null {
  const v = value?.trim();
  if (!v) return null;
  return /^https?:\/\//i.test(v) ? v : `${base}${v.replace(/^@/, "")}`;
}

/** schema.org graph for a branch page: WebSite + Restaurant (+ breadcrumbs on sub pages) */
/** The branch's lowercase wordmark and the other names set in the CMS, without the display name or repeats */
function otherNamesOf(tenant: Tenant, name: string): string[] {
  const seen = new Set([name.toLowerCase()]);
  return [tenant.name, ...(tenant.otherNames ?? [])]
    .map((n) => n?.trim())
    .filter((n): n is string => !!n && !seen.has(n.toLowerCase()) && !!seen.add(n.toLowerCase()));
}

export function buildTenantJsonLd(tenant: Tenant, path = "", lang: Lang = "en"): object {
  const name = displayName(tenant.name);
  const baseUrl = getTenantBaseUrl(tenant.domain);
  const restaurantId = `${baseUrl}/#restaurant`;
  const page = path ? TENANT_PAGES[path] : undefined;
  const isTemporarilyClosed = /temporar/i.test(tenant.status ?? "");
  const hours = parseOpeningHours(tenant.openingHours);
  const fmt = (m: number) =>
    `${String(Math.floor((m % 1440) / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

  const sameAs = [
    normalizeSocial(tenant.facebook, "https://www.facebook.com/"),
    normalizeSocial(tenant.instagram, "https://www.instagram.com/"),
    normalizeSocial(tenant.tiktok, "https://www.tiktok.com/@"),
    normalizeSocial(tenant.youtube, "https://www.youtube.com/"),
    normalizeSocial(tenant.threads, "https://www.threads.com/@"),
  ].filter(Boolean);

  const restaurant: Record<string, unknown> = {
    "@type": "Restaurant",
    "@id": restaurantId,
    name,
    ...(otherNamesOf(tenant, name).length ? { alternateName: otherNamesOf(tenant, name) } : {}),
    url: `${baseUrl}/`,
    description: tenantHomeDescription(tenant, name, cityOf(tenant.address)),
    image: restaurantImages(tenant),
    servesCuisine: ["Vietnamese", "Contemporary", "International"],
    hasMenu: `${baseUrl}/menu`,
    acceptsReservations: `${baseUrl}/reservation`,
    ...(tenant.priceRange?.trim() ? { priceRange: tenant.priceRange.trim() } : {}),
    parentOrganization: { "@id": ORGANIZATION_ID },
  };
  if (tenant.address) {
    restaurant.address = {
      "@type": "PostalAddress",
      streetAddress: tenant.address,
      addressLocality: cityOf(tenant.address),
      addressCountry: "VN",
    };
  }
  if (tenant.phone) restaurant.telephone = internationalPhone(tenant.phone);
  if (tenant.email) restaurant.email = tenant.email;
  if (sameAs.length) restaurant.sameAs = sameAs;
  if (hasRealCoordinates(tenant)) {
    restaurant.geo = {
      "@type": "GeoCoordinates",
      latitude: tenant.location!.latitude,
      longitude: tenant.location!.longitude,
    };
  }
  // Publish hours only while the branch is operating normally. Weekend hours, when set, apply to
  // Saturday and Sunday and the main hours to Monday to Friday.
  const weekend = parseOpeningHours(tenant.weekendHours ?? undefined);
  if (hours && !isTemporarilyClosed) {
    const spec = (days: string[], h: { open: number; close: number }) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: days,
      opens: fmt(h.open),
      closes: fmt(h.close),
    });
    const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
    restaurant.openingHoursSpecification = weekend
      ? [spec(weekdays, hours), spec(["Saturday", "Sunday"], weekend)]
      : spec([...weekdays, "Saturday", "Sunday"], hours);
  }

  const graph: object[] = [
    {
      "@type": "WebSite",
      "@id": `${baseUrl}/#website`,
      name,
      alternateName: [...otherNamesOf(tenant, name), `${name} by House of Senses`],
      url: `${baseUrl}/`,
      inLanguage: ["en", "vi"],
      publisher: { "@id": ORGANIZATION_ID },
    },
    restaurant,
  ];

  // Questions written in the CMS, on the page that shows them
  const faqSource = path === "vi" ? (hasVietnamesePage(tenant) ? translateDeep(tenant.guide) : null) : path ? null : tenant.guide;
  const faq = (faqSource?.faq ?? []).filter((q) => q.question?.trim() && plainText(q.answer).trim());
  if (faq.length) {
    graph.push({
      "@type": "FAQPage",
      "@id": `${baseUrl}/${path}#faq`,
      inLanguage: path === "vi" ? "vi" : "en",
      mainEntity: faq.map((q) => ({
        "@type": "Question",
        name: q.question!.trim(),
        acceptedAnswer: { "@type": "Answer", text: plainText(q.answer).trim() },
      })),
    });
  }

  if (page) {
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name, item: lang === "vi" ? `${baseUrl}/vi` : `${baseUrl}/` },
        lang === "vi" && TENANT_PAGES_VI[path as PageKey]
          ? { "@type": "ListItem", position: 2, name: TENANT_PAGES_VI[path as PageKey]!.label, item: `${baseUrl}${pagePath(path as PageKey, "vi")}` }
          : { "@type": "ListItem", position: 2, name: page.label, item: `${baseUrl}/${path}` },
      ],
    });
  }

  return { "@context": "https://schema.org", "@graph": graph };
}

/* ── Articles: /journal (English) and /vi/bai-viet (Vietnamese) ── */

const INDEXABLE: Metadata["robots"] = {
  index: true,
  follow: true,
  googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
};

/** The list of a branch's articles in one language */
export function buildArticleListMetadata(tenant: Tenant, lang: Lang): Metadata {
  const name = displayName(tenant.name);
  const baseUrl = getTenantBaseUrl(tenant.domain);
  const url = `${baseUrl}${articlePath(lang)}`;
  const title = tidy(format("Journal | {name}", { name }, lang));
  const description = clamp(
    format("Date nights, birthdays, family dinners and what is new on the menu at {name}, District 3, Ho Chi Minh City.", { name }, lang),
  );
  const image = tenantImage(tenant);
  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical: url,
      languages: { en: `${baseUrl}${articlePath("en")}`, vi: `${baseUrl}${articlePath("vi")}`, "x-default": `${baseUrl}${articlePath("en")}` },
    },
    openGraph: { title, description, url, siteName: name, locale: lang === "vi" ? "vi_VN" : LOCALE, type: "website", images: [{ url: image, alt: name }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
    robots: INDEXABLE,
  };
}

/** A legal page (privacy policy, terms of use): its own title, with its other language as an alternate */
export function buildLegalMetadata(tenant: Tenant, kind: LegalKind, lang: Lang, policy: LegalText, other: LegalText | null): Metadata {
  const name = displayName(tenant.name);
  const baseUrl = getTenantBaseUrl(tenant.domain);
  const url = `${baseUrl}${legalPath(kind, lang)}`;
  const title = tidy(`${policy.title?.trim()} | ${name}`);
  const description = clamp(policy.summary?.trim() || policy.title?.trim() || name);
  const otherLang: Lang = lang === "vi" ? "en" : "vi";
  const languages = other
    ? { [lang]: url, [otherLang]: `${baseUrl}${legalPath(kind, otherLang)}`, "x-default": `${baseUrl}${legalPath(kind, "en")}` }
    : undefined;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url, ...(languages ? { languages } : {}) },
    openGraph: { title, description, url, siteName: name, locale: lang === "vi" ? "vi_VN" : LOCALE, type: "website" },
    robots: INDEXABLE,
  };
}

function articleImage(tenant: Tenant, article: Article): string {
  const cover = coverOf(article);
  return (cover && resolveBackendMediaUrl(cover)) || tenantImage(tenant);
}

/** One article: its own title, description and canonical address */
export function buildArticleMetadata(tenant: Tenant, article: Article): Metadata {
  const name = displayName(tenant.name);
  const baseUrl = getTenantBaseUrl(tenant.domain);
  const url = `${baseUrl}${articlePath(article.language, article.slug)}`;
  // The two language versions point at each other (hreflang)
  const other = translationOf(article);
  const languages = other
    ? { [article.language]: url, [other.lang]: `${baseUrl}${articlePath(other.lang, other.slug)}` }
    : null;
  const title = tidy(article.metaTitle?.trim() || `${article.title} | ${name}`);
  const description = clamp(article.metaDescription?.trim() || article.excerpt?.trim() || article.title);
  const image = articleImage(tenant, article);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url, ...(languages ? { languages } : {}) },
    openGraph: {
      title,
      description,
      url,
      siteName: name,
      locale: article.language === "vi" ? "vi_VN" : LOCALE,
      type: "article",
      publishedTime: article.publishedAt,
      ...(article.updatedAt ? { modifiedTime: article.updatedAt } : {}),
      images: [{ url: image, alt: article.title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
    robots: INDEXABLE,
  };
}

/** schema.org for an article: a BlogPosting about the restaurant, and its breadcrumbs */
export function buildArticleJsonLd(tenant: Tenant, article: Article): object {
  const name = displayName(tenant.name);
  const baseUrl = getTenantBaseUrl(tenant.domain);
  const url = `${baseUrl}${articlePath(article.language, article.slug)}`;
  const listName = format("Journal", {}, article.language);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        "@id": `${url}#article`,
        headline: article.title.slice(0, 110),
        description: article.metaDescription?.trim() || article.excerpt?.trim() || undefined,
        image: articleImage(tenant, article),
        datePublished: article.publishedAt,
        ...(article.updatedAt ? { dateModified: article.updatedAt } : {}),
        inLanguage: article.language,
        mainEntityOfPage: url,
        url,
        author: { "@type": "Organization", name, url: `${baseUrl}/` },
        publisher: { "@id": ORGANIZATION_ID },
        about: { "@id": `${baseUrl}/#restaurant` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name, item: `${baseUrl}/` },
          { "@type": "ListItem", position: 2, name: listName, item: `${baseUrl}${articlePath(article.language)}` },
          { "@type": "ListItem", position: 3, name: article.title, item: url },
        ],
      },
    ],
  };
}

/* ── Group site: houseofsenses.vn ── */

export function buildRootMetadata(branches: TenantSummary[]): Metadata {
  const names = branches.map((b) => displayName(b.name));
  const title = "House of Senses | Restaurants in Ho Chi Minh City";
  const description = clamp(
    names.length
      ? `House of Senses is a family of restaurants in Ho Chi Minh City: ${names.join(", ")}. Find a branch, see menus and opening hours, and book a table.`
      : "House of Senses is a family of restaurants in Ho Chi Minh City. Find a branch, see menus and opening hours, and book a table.",
  );
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `${SITE_URL}/` },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/`,
      siteName: "House of Senses",
      locale: LOCALE,
      alternateLocale: ALTERNATE_LOCALE,
      type: "website",
      images: [{ url: DEFAULT_IMAGE, alt: "House of Senses" }],
    },
    twitter: { card: "summary_large_image", title, description, images: [DEFAULT_IMAGE] },
    robots: { index: true, follow: true, googleBot: { "max-image-preview": "large", "max-snippet": -1 } },
  };
}

export function buildRootJsonLd(branches: TenantSummary[], logoUrl?: string | null): object {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        name: "House of Senses",
        alternateName: ["houseofsenses.vn", "House of Senses Vietnam"],
        url: `${SITE_URL}/`,
        inLanguage: ["en", "vi"],
        publisher: { "@id": ORGANIZATION_ID },
      },
      {
        "@type": "Organization",
        "@id": ORGANIZATION_ID,
        name: "House of Senses",
        url: `${SITE_URL}/`,
        ...(logoUrl ? { logo: logoUrl } : {}),
        // Each branch is its own site; linking them here tells Google they belong together
        subOrganization: branches.map((b) => ({
          "@type": "Restaurant",
          "@id": `${tenantSiteUrl(b.domain)}/#restaurant`,
          name: displayName(b.name),
          url: `${tenantSiteUrl(b.domain)}/`,
          ...(b.address
            ? { address: { "@type": "PostalAddress", streetAddress: b.address, addressCountry: "VN" } }
            : {}),
          ...(b.phone ? { telephone: internationalPhone(b.phone) } : {}),
        })),
      },
    ],
  };
}

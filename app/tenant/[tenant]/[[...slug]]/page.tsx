import { notFound, permanentRedirect } from "next/navigation";
import HomeSections from "../../../(main)/home/_components/HomeSections";
import CTA from "../../../(main)/components/CTA";
import TenantHomeInteractive from "./TenantHomeInteractive";
import AboutPage from "../../../(main)/about/page";
import GalleryPage from "../../../(main)/gallery/page";
import ContactForm from "../../../(main)/contact/_components/ContactForm";
import ReservationForm from "../../../(main)/reservation/_components/ReservationForm";
import TenantFlipbookWrapper from "../../../(main)/menu/_components/TenantFlipbookWrapper";
import MenuText from "../../../(main)/menu/_components/MenuText";
import MenuTabs from "../../../(main)/menu/_components/MenuTabs";
import LuckyWheel from "../../../(main)/lucky-wheel/_components/LuckyWheel";
import VoucherPage from "../../../(main)/voucher/VoucherPage";
import ReservationLetter from "../../../(main)/reservation/ReservationLetter";
import ReservationLink from "../../../(main)/components/ReservationLink";
import BranchGuide from "../../../(main)/home/_components/BranchGuide";
import { resolveBackendMediaUrl } from "@/app/utils/media";
import { getMenuSource } from "@/api/queries";
import { displayName, fetchTenantByOtherDomain, fetchTenantServer } from "@/app/utils/tenantServer";
import { getTenantBaseUrl } from "@/app/utils/seo";
import ArticleList from "../../../(main)/journal/ArticleList";
import ArticleView from "../../../(main)/journal/ArticleView";
import JournalTeaser from "../../../(main)/journal/JournalTeaser";
import { fetchArticleServer, fetchArticlesServer, parseArticlePath } from "@/app/utils/articles";
import { companyOf, fetchLegalServer, legalIn, parseLegalPath } from "@/app/utils/privacy";
import LegalView from "../../../(main)/privacy/LegalView";
import { pageOfViSlug } from "@/app/i18n/pages";
import { format, type Lang } from "@/app/i18n/translate";
import ShopPage from "../../../(main)/shop/ShopPage";
import ShopTeaser from "../../../(main)/shop/ShopTeaser";
import { fetchShopPostsServer, parseShopPath, shopOf } from "@/app/utils/shop";

interface PageProps {
  params: Promise<{ tenant: string; slug?: string[] }>;
}

export default async function TenantPage({ params }: PageProps) {
  const { tenant: tenantSlug, slug = [] } = await params;
  const pathname = slug.join("/");

  const tenant = await fetchTenantServer(tenantSlug);
  if (!tenant) {
    // A second address of a branch (CMS: Other addresses) sends visitors and Google to its main one
    const main = await fetchTenantByOtherDomain(tenantSlug);
    if (main?.domain) permanentRedirect(`${getTenantBaseUrl(main.domain)}/${pathname}`);
    notFound();
  }

  // /voucher/<code>: a voucher's QR code opens here
  if (slug[0] === "voucher") {
    if (slug.length !== 2) notFound();
    return <VoucherPage code={decodeURIComponent(slug[1])} tenantDomain={tenant.domain} tenantName={tenant.name} />;
  }

  // /reservation/<booking no.>: the confirmation letter the booking form opens
  if (slug[0] === "reservation" && slug.length === 2) {
    return <ReservationLetter code={decodeURIComponent(slug[1])} />;
  }

  // Articles: /journal and /journal/<slug> (English), /vi/bai-viet and /vi/bai-viet/<slug> (Vietnamese)
  const articleRoute = parseArticlePath(slug);
  if (articleRoute) {
    if (!articleRoute.slug) {
      const articles = await fetchArticlesServer(tenant.id, articleRoute.lang);
      return <ArticleList tenantName={tenant.name} lang={articleRoute.lang} articles={articles} />;
    }
    const article = await fetchArticleServer(tenant.id, articleRoute.lang, decodeURIComponent(articleRoute.slug));
    if (!article) notFound();
    const more = (await fetchArticlesServer(tenant.id, articleRoute.lang, 5)).filter((a) => a.id !== article.id).slice(0, 4);
    return <ArticleView article={article} lang={articleRoute.lang} more={more} />;
  }

  // Legal pages: /privacy and /terms (English), /vi/chinh-sach-bao-mat and /vi/dieu-khoan-su-dung (Vietnamese)
  const legalRoute = parseLegalPath(slug);
  if (legalRoute) {
    const pages = await fetchLegalServer();
    const text = legalIn(pages, legalRoute.kind, legalRoute.lang);
    if (!text) notFound();
    return <LegalView kind={legalRoute.kind} text={text} lang={legalRoute.lang} company={companyOf(pages)} branchId={tenant.id} />;
  }

  // The shop downstairs (The Butter Club): /<its address> and /vi/<its address>
  const shopLang = parseShopPath(tenant, slug);
  if (shopLang) {
    return <ShopPage tenant={tenant} lang={shopLang} posts={await fetchShopPostsServer(tenant.id)} />;
  }

  // Home (English and /vi): the newest articles in both languages, for the "From the journal" list
  const isHome = pathname === "" || pathname === "home" || pathname === "vi";
  const [teaserEn, teaserVi] = isHome
    ? await Promise.all([fetchArticlesServer(tenant.id, "en", 3), fetchArticlesServer(tenant.id, "vi", 3)])
    : [[], []];
  const teaser = { en: teaserEn, vi: teaserVi };
  // The shop downstairs (The Butter Club) and its newest post, on the home page
  const homeShop = isHome ? shopOf(tenant) : null;
  const shopLatest = homeShop ? (await fetchShopPostsServer(tenant.id, 1))[0] ?? null : null;

  // Vietnamese pages: the English page under its Vietnamese address; each component
  // translates its own words from the address (app/i18n). Only while the branch's
  // Vietnamese pages are switched on in the CMS ("Show the Vietnamese page").
  const viPage = pageOfViSlug(slug);
  if (viPage) {
    if (!tenant.vi?.enabled) notFound();
    switch (viPage) {
      case "about":
        return <AboutPage />;
      case "gallery":
        return <GalleryPage />;
      case "contact":
        return <ContactForm currentTenant={tenant.domain} initialTenant={tenant} />;
      case "reservation":
        return <ReservationForm currentTenant={tenant.domain} />;
      case "menu":
        return <MenuPage tenant={tenant} lang="vi" />;
    }
  }

  switch (pathname) {
    case "":
    case "home": {
      const hasUpdates = (tenant.newMenu?.length ?? 0) > 0;
      return (
        <>
          {/* The updates modal opens over the page on load, so its image gets the bandwidth */}
          <HomeSections tenant={tenant} prioritizeImages={!hasUpdates} />
          {homeShop && <ShopTeaser shop={homeShop} latest={shopLatest} />}
          <BranchGuide content={tenant.guide} />
          <JournalTeaser articles={teaser} />
          <TenantHomeInteractive newMenu={tenant.newMenu ?? []} tenantName={tenant.name} />
        </>
      );
    }

    // The same home page in Vietnamese: each section translates its own text from the
    // address (app/i18n, kept up to date by the SEO agent), so it gets the English data and
    // can switch back in place. Switched on per branch in the CMS ("Show the Vietnamese page").
    case "vi": {
      if (!tenant.vi?.enabled) notFound();
      const hasUpdates = (tenant.newMenu?.length ?? 0) > 0;
      return (
        <>
          <HomeSections tenant={tenant} prioritizeImages={!hasUpdates} />
          {homeShop && <ShopTeaser shop={homeShop} latest={shopLatest} />}
          <BranchGuide content={tenant.guide} />
          <JournalTeaser articles={teaser} />
          <TenantHomeInteractive newMenu={tenant.newMenu ?? []} tenantName={tenant.name} />
        </>
      );
    }

    case "about":
      return <AboutPage />;

    case "menu":
      return <MenuPage tenant={tenant} lang="en" />;

    case "gallery":
      return <GalleryPage />;

    case "contact":
      return <ContactForm currentTenant={tenant.domain} initialTenant={tenant} />;

    case "reservation":
      return <ReservationForm currentTenant={tenant.domain} />;

    case "lucky-wheel":
      return <LuckyWheel />;

    default:
      notFound();
  }
}

/** The menu page, in English (/menu) or Vietnamese (/vi/thuc-don): the menu itself is the same */
function MenuPage({ tenant, lang }: { tenant: NonNullable<Awaited<ReturnType<typeof fetchTenantServer>>>; lang: Lang }) {
  const t = (key: string, values?: Record<string, string>) => format(key, values, lang);
  const menu = getMenuSource(tenant);
  const menuUrl = resolveBackendMediaUrl(menu.file);

  if (!menuUrl) {
    return (
      <section className="hs-shell pt-8 md:pt-12">
        <div className="hs-main">
          <p className="hs-note mb-6">{t("The menu")}</p>
          <h1 className="hs-hero max-w-[12ch]">{t("still being written.")}</h1>
          <p className="hs-lead mt-8">
            {tenant.phone
              ? t("{name} hasn't published its menu online yet. Call us on {phone} and we'll walk you through what's cooking.", { name: tenant.name, phone: tenant.phone })
              : t("{name} hasn't published its menu online yet. Call us and we'll walk you through what's cooking.", { name: tenant.name })}
          </p>
          <ReservationLink className="hs-btn hs-btn-solid mt-9">
            {t("Book a table")}
          </ReservationLink>
        </div>
      </section>
    );
  }
  const isPdf = /\.pdf(\?|$)/i.test(menuUrl);
  const flipbook = (
    <>
      <TenantFlipbookWrapper menuUrl={menuUrl} tenantName={tenant.name} imagePages={menu.pages} />
      {isPdf && (
        <p className="hs-shell pt-8">
          <a href={menuUrl} className="hs-link hs-main" target="_blank" rel="noopener">
            {t("Open the {name} menu as a PDF", { name: displayName(tenant.name) })}
          </a>
        </p>
      )}
    </>
  );
  return (
    <div>
      {/* The page's heading for search engines and screen readers; the flip book is the visual title */}
      <h1 className="sr-only">{t("{name} menu", { name: displayName(tenant.name) })}</h1>
      {tenant.menuText?.trim() ? (
        // Tabs only when there is a text menu to switch to
        <MenuTabs
          pdf={flipbook}
          text={<MenuText text={tenant.menuText} tenantName={displayName(tenant.name)} lang={lang} />}
        />
      ) : (
        flipbook
      )}
      <CTA />
    </div>
  );
}

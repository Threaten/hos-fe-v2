import type { Metadata } from 'next'
import { buildShopMetadata, parseShopPath } from '@/app/utils/shop'
import { buildArticleJsonLd, buildArticleListMetadata, buildArticleMetadata, buildLegalMetadata, buildTenantJsonLd, buildTenantMetadata } from '@/app/utils/seo'
import { fetchArticleServer, fetchArticlesServer, parseArticlePath, type Article } from '@/app/utils/articles'
import { displayName, fetchTenantServer } from '@/app/utils/tenantServer'
import { fetchLegalServer, legalIn, parseLegalPath } from '@/app/utils/privacy'
import { siteIcons } from '@/app/utils/siteIcon'
import { pageOfViSlug } from '@/app/i18n/pages'
import { JsonLd } from '@/app/components/JsonLd'

interface SlugLayoutProps {
  children: React.ReactNode
  params: Promise<{ tenant: string; slug?: string[] }>
}

const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tenant: string; slug?: string[] }>
}): Promise<Metadata> {
  const { tenant: slug, slug: path } = await params
  const tenant = await fetchTenantServer(slug)
  if (!tenant) return { title: 'House of Senses', robots: { index: false } }
  const articleRoute = parseArticlePath(path ?? [])
  let metadata: Metadata
  if (path?.[0] === 'reservation' && path.length === 2) {
    // A guest's own confirmation letter: never in search results
    metadata = { title: `Booking confirmed | ${displayName(tenant.name)}`, robots: { index: false, follow: false } }
  } else if (articleRoute?.slug) {
    const article = await fetchArticleServer(tenant.id, articleRoute.lang, decodeURIComponent(articleRoute.slug))
    metadata = article ? buildArticleMetadata(tenant, article) : { title: 'House of Senses', robots: { index: false } }
  } else if (articleRoute) {
    metadata = buildArticleListMetadata(tenant, articleRoute.lang)
    // An empty list is not worth a place in search results
    const articles = await fetchArticlesServer(tenant.id, articleRoute.lang, 1)
    if (!articles.length) metadata = { ...metadata, robots: { index: false, follow: true } }
  } else if (parseLegalPath(path ?? [])) {
    const { kind, lang } = parseLegalPath(path ?? [])!
    const pages = await fetchLegalServer()
    const text = legalIn(pages, kind, lang)
    metadata = text
      ? buildLegalMetadata(tenant, kind, lang, text, legalIn(pages, kind, lang === 'vi' ? 'en' : 'vi'))
      : { title: 'House of Senses', robots: { index: false } }
  } else if (parseShopPath(tenant, path ?? [])) {
    metadata = buildShopMetadata(tenant, parseShopPath(tenant, path ?? [])!)
  } else if (pageOfViSlug(path ?? [])) {
    // A Vietnamese page: /vi/gioi-thieu, /vi/lien-he, /vi/hinh-anh, /vi/dat-ban
    metadata = buildTenantMetadata(tenant, pageOfViSlug(path ?? [])!, 'vi')
  } else {
    metadata = buildTenantMetadata(tenant, path?.[0] ?? '')
  }
  // The branch's own logo as its tab icon (app/utils/siteIcon.ts); the shop's page sets its own
  if (metadata.icons) return metadata
  const icons = siteIcons(tenant.logo)
  return icons ? { ...metadata, icons } : metadata
}

export default async function SlugLayout({ children, params }: SlugLayoutProps) {
  const { tenant: slug, slug: path } = await params
  const tenant = await fetchTenantServer(slug)
  const mainColor = tenant?.mainColor?.trim()
  // An article page describes the article (and the restaurant behind it), not a site page
  const articleRoute = parseArticlePath(path ?? [])
  const article: Article | null =
    tenant && articleRoute?.slug
      ? await fetchArticleServer(tenant.id, articleRoute.lang, decodeURIComponent(articleRoute.slug))
      : null

  return (
    <>
      {/* Brand color from the backend, applied on the server so there is no flash of the default */}
      {mainColor && HEX_COLOR.test(mainColor) && (
        <style>{`:root { --color-main: ${mainColor}; }`}</style>
      )}
      {tenant && !articleRoute && (
        <JsonLd
          data={
            pageOfViSlug(path ?? [])
              ? buildTenantJsonLd(tenant, pageOfViSlug(path ?? [])!, 'vi')
              : buildTenantJsonLd(tenant, path?.[0] ?? '')
          }
        />
      )}
      {tenant && article && <JsonLd data={buildArticleJsonLd(tenant, article)} />}
      {children}
    </>
  )
}

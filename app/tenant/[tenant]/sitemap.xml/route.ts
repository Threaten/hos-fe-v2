import { fetchTenantServer } from "@/app/utils/tenantServer";
import { articleSitemapEntries, shopSitemapEntries, tenantSitemapEntries, toSitemapXml } from "@/app/utils/sitemapEntries";
import { fetchArticlesServer } from "@/app/utils/articles";

/**
 * {branch}.houseofsenses.vn/sitemap.xml. The middleware rewrites the subdomain
 * request to /tenant/{branch}/sitemap.xml. A route handler is used because a
 * sitemap.ts inside the dynamic [tenant] segment receives no params in Next 16.
 */
export const revalidate = 3600;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ tenant: string }> },
) {
  const { tenant: slug } = await params;
  const tenant = await fetchTenantServer(slug);
  if (!tenant) return new Response("Not found", { status: 404 });

  const updatedAt = (tenant as { updatedAt?: string }).updatedAt;
  const articles = await fetchArticlesServer(tenant.id, undefined, 500);
  const entries = [
    ...tenantSitemapEntries(tenant.domain, updatedAt, !!tenant.vi?.enabled),
    ...shopSitemapEntries(tenant.domain, tenant),
    ...articleSitemapEntries(tenant.domain, articles),
  ];
  return new Response(toSitemapXml(entries), {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}

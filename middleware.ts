import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { parsePath as parseRecoltePath } from "./app/recolte/_lib/i18n";

export const RECOLTE_SUBDOMAINS = ["recolte", "recoltedesaison"];

export function middleware(request: NextRequest) {
  const hostname = request.headers.get("host") || "";

  // Check if it's a subdomain
  // e.g., gold.localhost:3001 has a subdomain "gold"
  // e.g., red-bistro.houseofsenses.vn has a subdomain "red-bistro"
  // but localhost:3001 or houseofsenses.vn do not
  const parts = hostname.split(".");

  // Tell the root layout which language the page is in, so <html lang> is right in the first HTML.
  const { pathname: requestPath } = request.nextUrl;
  const headers = new Headers(request.headers);
  headers.set("x-hs-lang", requestPath === "/vi" || requestPath.startsWith("/vi/") ? "vi" : "en");

  // Skip if it's the admin subdomain (backend)
  if (hostname.startsWith("admin.")) {
    return NextResponse.next({ request: { headers } });
  }

  let subdomain: string | null = null;

  // Development: tenant.localhost:3001
  if (hostname.includes("localhost") && parts.length > 1) {
    subdomain = parts[0];
  }
  // Production: tenant.houseofsenses.vn (more than 2 parts means subdomain exists)
  else if (parts.length > 2) {
    subdomain = parts[0];
  }

  // Récolte de Saison, the House of Senses jam & sauce brand, is a site of its own (app/recolte),
  // not a branch: recolte.houseofsenses.vn (and recoltedesaison.…) → /recolte/vi/…, and its
  // English pages recolte.houseofsenses.vn/en/shop/… → /recolte/en/san-pham/… (recolte/_lib/i18n.ts)
  if (subdomain && RECOLTE_SUBDOMAINS.includes(subdomain)) {
    const url = request.nextUrl.clone();
    if (url.pathname === "/sitemap.xml" || url.pathname === "/robots.txt") {
      url.pathname = `/recolte${url.pathname}`;
    } else {
      const { lang, path } = parseRecoltePath(url.pathname);
      url.pathname = `/recolte/${lang}${path === "/" ? "" : path}`;
      headers.set("x-hs-lang", lang);
    }
    return NextResponse.rewrite(url, { request: { headers } });
  }

  // /recolte on the main domain: the brand lives on its own subdomain
  if ((!subdomain || subdomain === "www") && (requestPath === "/recolte" || requestPath.startsWith("/recolte/"))) {
    const url = request.nextUrl.clone();
    url.host = `${RECOLTE_SUBDOMAINS[0]}.${hostname.replace(/^www\./, "")}`;
    url.pathname = requestPath.slice("/recolte".length) || "/";
    return NextResponse.redirect(url);
  }

  // If we found a subdomain and it's not www, rewrite to tenant path
  if (subdomain && subdomain !== "www" && subdomain !== "admin") {
    const url = request.nextUrl.clone();

    // Rewrite to tenant-specific path
    const pathname = url.pathname;
    url.pathname = `/tenant/${subdomain}${pathname === "/" ? "" : pathname}`;

    return NextResponse.rewrite(url, { request: { headers } });
  }

  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, apple-touch-icon*.png (the site icon, from the CMS logo)
     * - public assets (media/, menu-images/, the pdf.js worker), which must
     *   resolve on tenant subdomains instead of being rewritten to /tenant/…
     * - recolte-icon.svg and recolte-payments/ (the Récolte favicon and payment logos)
     */
    "/((?!api|_next/static|_next/image|favicon.ico|apple-touch-icon|media/|menu-images/|pdf\\.worker\\.min\\.js|recolte-icon\\.svg|recolte-payments/).*)",
  ],
};

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { parsePath as parseRecoltePath } from "./app/recolte/_lib/i18n";

export const RECOLTE_SUBDOMAINS = ["bonnesaison"];
/** The brand's earlier names: these move, address and all, to bonnesaison.<host> */
const RECOLTE_OLD_SUBDOMAINS = ["recolte", "recoltedesaison", "bonne-saison"];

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

  // Bonne Saison, the House of Senses jam & sauce brand, is a site of its own (app/recolte),
  // not a branch: bonnesaison.houseofsenses.vn → /recolte/vi/…, and its
  // English pages bonnesaison.houseofsenses.vn/en/shop/… → /recolte/en/san-pham/… (recolte/_lib/i18n.ts)
  if (subdomain && RECOLTE_OLD_SUBDOMAINS.includes(subdomain)) {
    const host = `${RECOLTE_SUBDOMAINS[0]}.${hostname.split(".").slice(1).join(".")}`;
    return NextResponse.redirect(publicUrl(request, host, request.nextUrl.pathname), 301);
  }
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
    const host = `${RECOLTE_SUBDOMAINS[0]}.${hostname.replace(/^www\./, "")}`;
    return NextResponse.redirect(publicUrl(request, host, requestPath.slice("/recolte".length) || "/"), 301);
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

/**
 * An address as visitors see it. Behind nginx, request.nextUrl carries the app's own port
 * (:3001), so a redirect built from it would send people to https://…:3001.
 */
function publicUrl(request: NextRequest, host: string, pathname: string) {
  const proto = request.headers.get("x-forwarded-proto") ?? request.nextUrl.protocol.replace(":", "");
  return new URL(`${proto}://${host}${pathname}${request.nextUrl.search}`);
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
     * - recolte-icon.svg, recolte-payments/ and bonne-saison/ (the favicon, payment logos, share images)
     */
    "/((?!api|_next/static|_next/image|favicon.ico|apple-touch-icon|media/|menu-images/|pdf\\.worker\\.min\\.js|recolte-icon\\.svg|recolte-payments/|bonne-saison/).*)",
  ],
};

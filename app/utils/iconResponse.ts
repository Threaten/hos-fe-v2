import sharp from "sharp";
import { logoForHost } from "@/app/utils/siteIcon";

/**
 * The site's logo from the CMS as a square PNG (see app/utils/siteIcon.ts). A logo that is not
 * square is centred on a square, so it is never cut off or stretched.
 */
export async function iconResponse(request: Request, size: number, { shop = false }: { shop?: boolean } = {}) {
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
  const logoUrl = await logoForHost(host, shop);
  if (!logoUrl) return new Response("No logo in the CMS", { status: 404 });
  const res = await fetch(logoUrl, { next: { revalidate: 300 } });
  if (!res.ok) return new Response("Logo could not be loaded", { status: 502 });
  const input = Buffer.from(await res.arrayBuffer())
  if (shop) {
    // The shop's logo is a wide cream script cut out of black: put back on its black, filling the width
    const inner = Math.round(size * 0.9);
    const logo = await sharp(input, { density: 300 })
      .resize(inner, inner, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .toBuffer();
    const png = await sharp({ create: { width: size, height: size, channels: 4, background: { r: 20, g: 18, b: 16, alpha: 1 } } })
      .composite([{ input: logo, gravity: "center" }])
      .png()
      .toBuffer();
    return new Response(new Uint8Array(png), {
      headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=86400, s-maxage=86400" },
    });
  }
  // A logo that is not square is padded with its own corner colour, so the icon looks like one
  // piece. A transparent corner stays transparent, except on the home-screen icon (180), which gets
  // white: iOS shows transparency as black.
  const corner = await sharp(input, { density: 300 })
    .ensureAlpha()
    .extract({ left: 0, top: 0, width: 1, height: 1 })
    .raw()
    .toBuffer();
  const [r, g, b, a] = corner;
  const background =
    a > 250
      ? { r, g, b, alpha: 1 }
      : size === 180
        ? { r: 255, g: 255, b: 255, alpha: 1 }
        : { r: 0, g: 0, b: 0, alpha: 0 };
  const png = await sharp(input, { density: 300 })
    .resize(size, size, { fit: "contain", background })
    .png()
    .toBuffer();
  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      // The page links carry ?v=<logo version>, so a new logo is a new URL; one day is a safe cache.
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
    },
  });
}

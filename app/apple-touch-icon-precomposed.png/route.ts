import { iconResponse } from "@/app/utils/iconResponse";

/**
 * Safari and iOS ask for /apple-touch-icon.png (and the "-precomposed" variant) on their own,
 * whatever the page links to: the CMS logo, 180 px on white.
 */
export function GET(request: Request) {
  return iconResponse(request, 180);
}

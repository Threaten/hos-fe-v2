import { iconResponse } from "@/app/utils/iconResponse";

/** /favicon.ico, which browsers and crawlers ask for directly: the CMS logo, 48 px. */
export function GET(request: Request) {
  return iconResponse(request, 48);
}

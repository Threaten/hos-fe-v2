import { iconResponse } from "@/app/utils/iconResponse";
import { ICON_SIZES } from "@/app/utils/siteIcon";

/** GET /api/icon?s=48: the CMS logo as a square PNG of that size (48, 96, 180, 192 or 512); &shop=1: the shop downstairs' logo. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const asked = Number(params.get("s"));
  const size = (ICON_SIZES as readonly number[]).includes(asked) ? asked : 48;
  return iconResponse(request, size, { shop: params.get("shop") === "1" });
}

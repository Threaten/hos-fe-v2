import { iconResponse } from "@/app/utils/iconResponse";
import { ICON_SIZES } from "@/app/utils/siteIcon";

/** GET /api/icon?s=48: the CMS logo as a square PNG of that size (48, 96, 180, 192 or 512). */
export async function GET(request: Request) {
  const asked = Number(new URL(request.url).searchParams.get("s"));
  const size = (ICON_SIZES as readonly number[]).includes(asked) ? asked : 48;
  return iconResponse(request, size);
}

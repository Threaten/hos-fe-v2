"use client";

import { usePathname } from "next/navigation";
import { useTenant } from "@/app/contexts/TenantContext";
import { useLang } from "@/app/i18n/useT";
import { shopOf, shopPath } from "@/app/utils/shopPaths";

/** The shop downstairs (The Butter Club) when its page is the one open, else null */
export function useShopPage() {
  const { tenant } = useTenant();
  const lang = useLang();
  const pathname = usePathname();
  const shop = shopOf(tenant);
  return shop && pathname.replace(/\/$/, "") === shopPath(shop, lang) ? shop : null;
}

"use client";

import { tidyBreaks } from "@/app/utils/keepNames";
import { useTenant } from "@/app/contexts/TenantContext";
import { useLang } from "@/app/i18n/useT";
import { usePathname } from "next/navigation";
import { SHOP_CREAM, shopOf, shopPath } from "@/app/utils/shopPaths";

/**
 * Announcement strip in the branch colour, when the CMS has one switched on. On the page of the
 * shop downstairs (The Butter Club) the shop's own announcement shows instead, black, in the butter cream of its logo.
 */
export default function Topbar() {
  const { tenant } = useTenant();
  const lang = useLang();
  const pathname = usePathname();
  const shop = shopOf(tenant);
  const onShop = !!shop && pathname.replace(/\/$/, "") === shopPath(shop, lang);
  const notification = onShop ? shop.topbar : tenant?.topbarNotification;
  // On /vi the Vietnamese message from the CMS wins; without one, the English message
  // (already run through vi.json by the branch context) is shown
  const message = (lang === "vi" && notification?.messageVi?.trim()) || notification?.message;
  if (!notification?.enabled || !message) return null;

  return (
    <p
      className="hs-ui w-full py-2.5 hos-gutter text-center"
      style={onShop ? { backgroundColor: "var(--ink)", color: SHOP_CREAM } : { backgroundColor: "var(--pen)", color: "var(--on-pen)" }}
    >
      {tidyBreaks(message)}
    </p>
  );
}

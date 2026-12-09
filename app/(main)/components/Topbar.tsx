"use client";

import { tidyBreaks } from "@/app/utils/keepNames";
import { useTenant } from "@/app/contexts/TenantContext";
import { useLang } from "@/app/i18n/useT";

/** Announcement strip in the branch colour, when the CMS has one switched on */
export default function Topbar() {
  const { tenant } = useTenant();
  const lang = useLang();
  const notification = tenant?.topbarNotification;
  // On /vi the Vietnamese message from the CMS wins; without one, the English message
  // (already run through vi.json by the branch context) is shown
  const message = (lang === "vi" && notification?.messageVi?.trim()) || notification?.message;
  if (!notification?.enabled || !message) return null;

  return (
    <p
      className="hs-ui w-full py-2.5 hos-gutter text-center"
      style={{ backgroundColor: "var(--pen)", color: "var(--on-pen)" }}
    >
      {tidyBreaks(message)}
    </p>
  );
}

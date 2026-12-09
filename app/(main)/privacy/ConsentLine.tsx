"use client";

import Link from "next/link";
import { useLang } from "@/app/i18n/useT";
import { usePrivacyLinks } from "@/app/contexts/PrivacyContext";
import { privacyPath } from "@/app/utils/privacy";

/** Whether the consent line shows: once the policy and its wording are in the CMS */
export function useConsentShown(): boolean {
  const lang = useLang();
  const links = usePrivacyLinks().privacy;
  return Boolean((links[lang] ?? links.en)?.consent);
}

/**
 * Above a form's send button: what the guest agrees to by sending, with a link to the privacy
 * policy, in the page's language. Sending the form records that consent with the booking or
 * message (time and policy version, stamped by the server). The wording comes from the CMS.
 */
export default function ConsentLine({ className = "" }: { className?: string }) {
  const lang = useLang();
  const links = usePrivacyLinks().privacy;
  const text = links[lang] ?? links.en;
  if (!text?.consent) return null;
  const linkLang = links[lang] ? lang : "en";
  return (
    <p className={`hs-meta max-w-[60ch] ${className}`}>
      {text.consent}{" "}
      {/* The policy name never splits across two lines; the full stop stays with it */}
      <span className="whitespace-nowrap">
        <Link href={privacyPath(linkLang)} className="hs-link" target="_blank">
          {text.title}
        </Link>
        .
      </span>
    </p>
  );
}

"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { switchLanguageInPlace, useLang, useT } from "@/app/i18n/useT";
import type { Lang } from "@/app/i18n/translate";
import { usePathname } from "next/navigation";
import { ArrowDown } from "./Icons";
import { pageOfPath, pagePath } from "@/app/i18n/pages";
import { articlePath, parseArticlePath } from "@/app/utils/articles";
import { legalPath, parseLegalPath } from "@/app/utils/privacy";

const LABEL: Record<Lang, string> = { en: "EN", vi: "VN" };
const NAME: Record<Lang, string> = { en: "English", vi: "Tiếng Việt" };

/**
 * The same page in the other language: the page's own hreflang link when it has one (an article
 * and its translation), else the page at its address in that language, else that language's home.
 */
function otherLanguageHref(pathname: string, to: Lang): string {
  if (typeof document !== "undefined") {
    const alt = document.querySelector<HTMLLinkElement>(`link[rel="alternate"][hreflang="${to}"]`)?.href;
    if (alt) {
      const url = new URL(alt, window.location.href);
      if (url.host === window.location.host) return url.pathname;
    }
  }
  const page = pageOfPath(pathname);
  if (page) return pagePath(page.key, to);
  const segments = pathname.split("/").filter(Boolean);
  if (parseArticlePath(segments)) return articlePath(to);
  const legal = parseLegalPath(segments);
  if (legal) return legalPath(legal.kind, to);
  return pagePath("home", to);
}

/**
 * "EN" with an arrow; opened, a dark panel lists the languages in place, the current one on top.
 * Shown only when the branch has its Vietnamese page switched on.
 */
export default function LanguageMenu({ className = "" }: { className?: string }) {
  const lang = useLang();
  const t = useT();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const pathname = usePathname() ?? "/";
  const others = (["en", "vi"] as Lang[]).filter((l) => l !== lang);
  // Worked out when the menu opens, once the page's hreflang links are in the document head
  const [hrefs, setHrefs] = useState<Partial<Record<Lang, string>>>({});
  useEffect(() => {
    if (open) setHrefs(Object.fromEntries(others.map((l) => [l, otherLanguageHref(pathname, l)])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pathname]);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div ref={root} className={`relative inline-block ${className}`}>
      <button
        ref={button}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={listId}
        aria-label={t("Language: {name}", { name: NAME[lang] })}
        className="inline-flex items-center gap-1.5 hover:opacity-60 transition-opacity duration-300"
      >
        {LABEL[lang]} <ArrowDown className="w-3.5 h-3.5" />
      </button>
      {open && (
        <div
          id={listId}
          className="absolute z-30 -top-3 -left-4 min-w-[7rem] px-4 py-3 flex flex-col gap-2 text-left shadow-lg"
          style={{ background: "var(--ink)", color: "var(--paper)" }}
        >
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              button.current?.focus();
            }}
            aria-label={t("Close")}
            className="inline-flex items-center gap-1.5 hover:opacity-60 transition-opacity duration-300"
          >
            {LABEL[lang]} <ArrowDown className="w-3.5 h-3.5 rotate-180" />
          </button>
          {others.map((l) => (
            <Link
              key={l}
              href={hrefs[l] ?? pagePath("home", l)}
              scroll={false}
              hrefLang={l}
              lang={l}
              aria-label={NAME[l]}
              onClick={(e) => {
                switchLanguageInPlace(e, l);
                setOpen(false);
              }}
              className="hover:opacity-60 transition-opacity duration-300"
            >
              {LABEL[l]}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

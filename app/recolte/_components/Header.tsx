"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Menu, ShoppingBag, X } from "lucide-react";
import { BranchList } from "./Branches";
import { useCart } from "./Cart";
import type { Branch } from "../_lib/branches";
import { useLang } from "./Lang";
import { Wordmark } from "./Logo";
import { parsePath, switchLang } from "../_lib/i18n";

/**
 * Set like the jar label: the logo dead centre, the links to its left and the branches,
 * language and basket to its right, all in the one red on cream. A hairline appears under the bar
 * once the page scrolls. Below xl the links fold into a menu opened from the left.
 */
export default function Header({ announcement, branches }: { announcement?: string | null; branches: Branch[] }) {
  const cart = useCart();
  const { lang, t, href } = useLang();
  const pathname = usePathname() ?? "/";
  const here = parsePath(pathname).path;
  const NAV = [
    { href: "/san-pham", label: t.nav.shop },
    { href: "/cau-chuyen#mua-vu", label: t.nav.calendar },
    { href: "/cau-chuyen", label: t.nav.story },
    { href: "/qua-tet", label: t.nav.tet },
    { href: "/hoi-dap", label: t.nav.faq },
  ];
  const other = lang === "vi" ? "en" : "vi";
  const [menu, setMenu] = useState(false);
  const [homes, setHomes] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const bar = useRef<HTMLElement>(null);

  useEffect(() => {
    setMenu(false);
    setHomes(false);
  }, [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (!menu && !homes) return;
    const shut = () => {
      setMenu(false);
      setHomes(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && shut();
    const onPress = (e: PointerEvent) => !bar.current?.contains(e.target as Node) && shut();
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPress);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPress);
    };
  }, [menu, homes]);

  const active = (path: string) => !path.includes("#") && path !== "/" && (here === path || here.startsWith(`${path}/`));
  const count = cart.ready ? cart.count : 0;

  return (
    <>
      {announcement && (
        <div className="bg-[var(--rs-red)] px-4 py-2 text-center text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-[var(--rs-on-red)]">{announcement}</div>
      )}
      <header
        ref={bar}
        className={`sticky top-0 z-40 border-b bg-[var(--rs-paper)] transition-colors duration-300 ${
          scrolled || menu || homes ? "border-[var(--rs-line)]" : "border-transparent"
        }`}
      >
        <div className="rs-wrap grid h-[76px] grid-cols-[1fr_auto_1fr] items-center gap-4">
          <div className="-ml-2 flex items-center justify-self-start xl:-ml-3">
            <button
              type="button"
              className="p-2 xl:hidden"
              onClick={() => {
                setHomes(false);
                setMenu((m) => !m);
              }}
              aria-expanded={menu}
              aria-controls="rs-menu"
              aria-label={menu ? t.nav.closeMenu : t.nav.openMenu}
            >
              {menu ? <X size={22} strokeWidth={1.75} /> : <Menu size={22} strokeWidth={1.75} />}
            </button>
            <nav aria-label={t.nav.main} className="hidden xl:block">
              <ul className="flex items-center gap-0.5 text-[0.75rem] font-medium uppercase tracking-[0.06em]">
                {NAV.map((n) => {
                  const on = active(n.href);
                  return (
                    <li key={n.href}>
                      <Link
                        href={href(n.href)}
                        aria-current={on ? "page" : undefined}
                        className={`whitespace-nowrap rounded-full px-3 py-1.5 decoration-[1.5px] underline-offset-[7px] transition-colors hover:bg-[color-mix(in_oklab,var(--rs-red)_9%,transparent)] ${
                          on ? "underline" : ""
                        }`}
                      >
                        {n.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>

          <Link href={href("/")} aria-label={t.home} className="flex flex-col items-center">
            <Wordmark className="h-9 w-auto sm:h-10" />
            <span className="mt-1.5 text-[0.5625rem] font-medium uppercase leading-none tracking-[0.16em]">{t.brandBy}</span>
          </Link>

          <div className="-mr-2 flex items-center justify-self-end text-[0.8125rem] font-medium uppercase tracking-[0.06em]">
            {/* Below md the branches are in the menu */}
            {branches.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setMenu(false);
                  setHomes((o) => !o);
                }}
                aria-expanded={homes}
                aria-controls="rs-branches"
                className="hidden items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 uppercase transition-colors hover:bg-[color-mix(in_oklab,var(--rs-red)_9%,transparent)] md:flex"
              >
                {t.branches.label}
                <ChevronDown size={14} className={`transition-transform duration-300 ${homes ? "rotate-180" : ""}`} />
              </button>
            )}
            <Link
              href={switchLang(pathname, other)}
              hrefLang={other}
              lang={other}
              className="hidden rounded-full px-3 py-1.5 transition-colors hover:bg-[color-mix(in_oklab,var(--rs-red)_9%,transparent)] sm:block"
              aria-label={t.nav.otherLang}
            >
              {t.nav.otherLangShort}
            </Link>
            <button
              type="button"
              onClick={() => cart.setOpen(true)}
              className="flex items-center gap-2 rounded-full py-1.5 pl-3 pr-1.5 uppercase transition-colors hover:bg-[color-mix(in_oklab,var(--rs-red)_9%,transparent)]"
              aria-label={t.cart.aria(count)}
            >
              <span className="hidden whitespace-nowrap sm:inline">{t.cart.short}</span>
              <ShoppingBag size={20} strokeWidth={1.75} className="sm:hidden" aria-hidden />
              <span
                className={`grid h-6 min-w-6 place-items-center rounded-full px-1 text-[0.6875rem] tabular-nums ${
                  count > 0 ? "bg-[var(--rs-red)] text-[var(--rs-on-red)]" : "border border-[var(--rs-line)]"
                }`}
              >
                {count}
              </span>
            </button>
          </div>
        </div>

        {homes && (
          <div id="rs-branches" className="rs-fade-enter absolute inset-x-0 top-full max-h-[calc(100dvh-7rem)] overflow-y-auto border-y border-[var(--rs-line)] bg-[var(--rs-paper)]">
            <div className="rs-wrap py-10">
              <p className="rs-eyebrow mb-6">{t.branches.title}</p>
              <BranchList branches={branches} colors />
            </div>
          </div>
        )}

        {menu && (
          <nav id="rs-menu" aria-label={t.nav.menu} className="rs-fade-enter max-h-[calc(100dvh-76px)] overflow-y-auto border-t border-[var(--rs-line)] bg-[var(--rs-paper)] xl:hidden">
            <ul className="rs-wrap divide-y divide-[var(--rs-line)] pb-6 pt-2">
              {[...NAV, { href: "/tra-cuu", label: t.nav.track }, { href: switchLang(pathname, other), label: t.nav.otherLang, raw: true }].map((n) => (
                <li key={n.href}>
                  <Link
                    href={"raw" in n ? n.href : href(n.href)}
                    onClick={() => setMenu(false)}
                    className="rs-display flex items-center justify-between py-3.5 text-[1.5rem]"
                  >
                    <span className={active(n.href) ? "underline decoration-2 underline-offset-[6px]" : ""}>{n.label}</span>
                    <span className="text-base not-italic" aria-hidden>
                      →
                    </span>
                  </Link>
                </li>
              ))}
              {branches.length > 0 && (
                <li className="md:hidden">
                  <details className="group">
                    <summary className="rs-display flex cursor-pointer list-none items-center justify-between py-3.5 text-[1.5rem] [&::-webkit-details-marker]:hidden">
                      {t.branches.label}
                      <ChevronDown size={20} className="transition-transform duration-300 group-open:rotate-180" />
                    </summary>
                    <div className="pb-6 pt-2">
                      <BranchList branches={branches} colors />
                    </div>
                  </details>
                </li>
              )}
            </ul>
          </nav>
        )}
      </header>
    </>
  );
}

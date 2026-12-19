"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { useCart } from "./Cart";
import { useLang } from "./Lang";
import { parsePath, switchLang } from "../_lib/i18n";

export function Wordmark({
  className = "",
  by = "par House of Senses",
  size = "md",
  center,
}: {
  className?: string;
  by?: string;
  size?: "md" | "lg";
  center?: boolean;
}) {
  return (
    <span className={`inline-flex flex-col leading-none ${center ? "items-center text-center" : ""} ${className}`}>
      <span className={`rs-display whitespace-nowrap ${size === "lg" ? "text-[2rem] sm:text-[2.5rem]" : "text-[1.3125rem] sm:text-[1.625rem]"}`}>
        Récolte de Saison
      </span>
      <span className="mt-1.5 text-[0.5625rem] font-medium uppercase tracking-[0.16em] sm:text-[0.625rem]">{by}</span>
    </span>
  );
}

/**
 * Set like the jar label: the name dead centre in heavy italic, the links to its left and the
 * language and basket to its right, all in the one red on cream. A hairline appears under the bar
 * once the page scrolls. Below xl the links fold into a menu opened from the left.
 */
export default function Header({ announcement }: { announcement?: string | null }) {
  const cart = useCart();
  const { lang, t, href } = useLang();
  const pathname = usePathname() ?? "/";
  const here = parsePath(pathname).path;
  const NAV = [
    { href: "/san-pham", label: t.nav.shop },
    { href: "/cau-chuyen#mua-vu", label: t.nav.calendar },
    { href: "/cau-chuyen", label: t.nav.story },
    { href: "/#qua-tang", label: t.nav.gifts },
    { href: "/hoi-dap", label: t.nav.faq },
  ];
  const other = lang === "vi" ? "en" : "vi";
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => setMenu(false), [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (!menu) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [menu]);

  const active = (path: string) => !path.includes("#") && path !== "/" && (here === path || here.startsWith(`${path}/`));
  const count = cart.ready ? cart.count : 0;

  return (
    <>
      {announcement && (
        <div className="bg-[var(--rs-red)] px-4 py-2 text-center text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-[var(--rs-on-red)]">{announcement}</div>
      )}
      <header
        className={`sticky top-0 z-40 border-b bg-[var(--rs-paper)] transition-colors duration-300 ${
          scrolled || menu ? "border-[var(--rs-line)]" : "border-transparent"
        }`}
      >
        <div className="rs-wrap grid h-[76px] grid-cols-[1fr_auto_1fr] items-center gap-4">
          <div className="-ml-2 flex items-center justify-self-start">
            <button
              type="button"
              className="p-2 xl:hidden"
              onClick={() => setMenu((m) => !m)}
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
                        className={`whitespace-nowrap rounded-full px-3 py-1.5 transition-colors ${
                          on ? "bg-[var(--rs-red)] text-[var(--rs-on-red)]" : "hover:bg-[color-mix(in_oklab,var(--rs-red)_9%,transparent)]"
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

          <Link href={href("/")} aria-label={t.home}>
            <Wordmark by={t.brandBy} center />
          </Link>

          <div className="-mr-2 flex items-center justify-self-end text-[0.8125rem] font-medium uppercase tracking-[0.06em]">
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
              <span>{t.cart.short}</span>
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

        {menu && (
          <nav id="rs-menu" aria-label={t.nav.menu} className="rs-fade-enter border-t border-[var(--rs-line)] bg-[var(--rs-paper)] lg:hidden">
            <ul className="rs-wrap divide-y divide-[var(--rs-line)] pb-6 pt-2">
              {[...NAV, { href: "/tra-cuu", label: t.nav.track }, { href: switchLang(pathname, other), label: t.nav.otherLang, raw: true }].map((n) => (
                <li key={n.href}>
                  <Link
                    href={"raw" in n ? n.href : href(n.href)}
                    onClick={() => setMenu(false)}
                    className={`rs-display flex items-center justify-between py-4 text-[1.75rem] ${active(n.href) ? "underline decoration-2 underline-offset-[6px]" : ""}`}
                  >
                    {n.label}
                    <span className="text-base not-italic" aria-hidden>
                      →
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </header>
    </>
  );
}

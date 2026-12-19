"use client";

import { createContext, useContext } from "react";
import { DICT, type Dict } from "../_lib/dict";
import { href as hrefFor, type Lang } from "../_lib/i18n";

/** The page's language, for client components (the layout sets it from the address) */
const LangContext = createContext<Lang>("vi");

export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

export function useLang(): { lang: Lang; t: Dict; href: (path: string) => string } {
  const lang = useContext(LangContext);
  return { lang, t: DICT[lang], href: (path: string) => hrefFor(lang, path) };
}

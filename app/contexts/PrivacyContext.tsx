"use client";

import { createContext, useContext } from "react";
import type { LegalLinks } from "@/app/utils/privacy";

/** The legal pages' names, the consent wording and the company details, read once by the branch layout */
const PrivacyContext = createContext<LegalLinks>({ privacy: {}, terms: {}, company: null });

export function PrivacyProvider({ links, children }: { links: LegalLinks; children: React.ReactNode }) {
  return <PrivacyContext.Provider value={links}>{children}</PrivacyContext.Provider>;
}

export const usePrivacyLinks = () => useContext(PrivacyContext);

import type { Metadata } from "next";
import "../../globals.css";
import Topbar from "../../(main)/components/Topbar";
import Navbar from "../../(main)/components/Navbar";
import SiteHeader from "../../(main)/components/SiteHeader";
import Footer from "../../(main)/components/Footer";
import PageTransition from "../../(main)/components/PageTransition";
import { TenantProvider } from "../../contexts/TenantContext";
import { fetchTenantServer } from "@/app/utils/tenantServer";
import { fetchPrivacyServer, privacyLinks } from "@/app/utils/privacy";
import { PrivacyProvider } from "@/app/contexts/PrivacyContext";
import LangRoot from "@/app/i18n/LangRoot";

// Page-level metadata is generated dynamically by [[...slug]]/layout.tsx.
// This fallback applies only if no child segment provides metadata.
export const metadata: Metadata = {
  title: "House of Senses",
  description:
    "House of Senses branch pages with menus, reservations, contact details, and locations across Vietnam.",
};

export default async function TenantLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ tenant: string }>;
}>) {
  const { tenant: slug } = await params;
  // Resolve the branch on the server so the header, footer and page copy are
  // in the initial HTML that crawlers read, not filled in after hydration
  const [tenant, privacy] = await Promise.all([fetchTenantServer(slug), fetchPrivacyServer()]);

  return (
    <TenantProvider initialTenant={tenant}>
      <PrivacyProvider links={privacyLinks(privacy)}>
      <LangRoot className="hs-paper min-h-screen flex flex-col">
        <SiteHeader>
          <Topbar />
          <Navbar />
        </SiteHeader>
        <main className="flex-1">
          <PageTransition>{children}</PageTransition>
        </main>
        <Footer />
      </LangRoot>
      </PrivacyProvider>
    </TenantProvider>
  );
}

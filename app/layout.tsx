import type { Metadata } from "next";
import { Inconsolata } from "next/font/google";
import { headers } from "next/headers";
import "./globals.css";
import ScrollReveal from "./components/ScrollReveal";
import { siteIcons } from "./utils/siteIcon";
import { fetchHomeInformationServer } from "./utils/tenantServer";

// One typeface everywhere: headlines, reading text and the small uppercase
// labels. Covers Vietnamese.
const inconsolata = Inconsolata({
  subsets: ["latin", "latin-ext", "vietnamese"],
  variable: "--font-inconsolata",
  display: "swap",
});

const baseMetadata: Metadata = {
  metadataBase: new URL("https://houseofsenses.vn"),
  title: { default: "House of Senses", template: "%s | House of Senses" },
  description: "House of Senses restaurants, menus, reservations, and branch information.",
  applicationName: "House of Senses",
  // Only needed for a URL-prefix Search Console property; a Domain property is verified by DNS
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION } }
    : {}),
};

// Tab and home-screen icon: the logo in Home Information (branch pages use their own logo,
// set in tenant/[tenant]/[[...slug]]/layout.tsx).
export async function generateMetadata(): Promise<Metadata> {
  const home = await fetchHomeInformationServer();
  const icons = siteIcons(home?.logo);
  return icons ? { ...baseMetadata, icons } : baseMetadata;
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang={(await headers()).get("x-hs-lang") === "vi" ? "vi" : "en"} className={inconsolata.variable}>
      <body>
        {children}
        <ScrollReveal />
      </body>
    </html>
  );
}

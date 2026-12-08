"use client";

import dynamic from "next/dynamic";
import { useT } from "@/app/i18n/useT";

function Opening() {
  const t = useT();
  return (
    <div className="w-full min-h-[70vh] flex flex-col items-center justify-center px-4">
      <p className="hs-note animate-pulse">{t("Opening the menu…")}</p>
    </div>
  );
}

const TenantFlipbook = dynamic(() => import("./TenantFlipbook"), {
  ssr: false,
  loading: () => <Opening />,
});

interface TenantFlipbookWrapperProps {
  menuUrl: string;
  tenantName: string;
  imagePages?: Array<{
    url?: string;
    filename?: string;
    id?: string;
  }>;
}

export default function TenantFlipbookWrapper({
  menuUrl,
  tenantName,
  imagePages,
}: TenantFlipbookWrapperProps) {
  return <TenantFlipbook menuUrl={`${menuUrl}`} tenantName={tenantName} imagePages={imagePages} />;
}

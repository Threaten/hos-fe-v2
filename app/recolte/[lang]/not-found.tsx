"use client";

import Link from "next/link";
import Logo from "../_components/Logo";
import { useLang } from "../_components/Lang";

/** Any address that leads nowhere on Bonne Saison, in the site's own clothes and language */
export default function RecolteNotFound() {
  const { t, href } = useLang();
  const k = t.lost;
  return (
    <div className="rs-wrap flex flex-col items-start pb-[var(--rs-section)] pt-20 md:pt-28">
      <Logo className="mb-10 w-12" title="" />
      <p className="rs-eyebrow mb-5">{k.eyebrow}</p>
      <h1 className="rs-display rs-h1 max-w-[14ch]">{k.title}</h1>
      <p className="rs-lead mt-6">{k.text}</p>
      <div className="mt-10 flex flex-wrap items-center gap-6">
        <Link href={href("/san-pham")} className="rs-btn">
          {k.shop}
        </Link>
        <Link href={href("/")} className="rs-link text-[0.9375rem]">
          {k.home}
        </Link>
      </div>
    </div>
  );
}

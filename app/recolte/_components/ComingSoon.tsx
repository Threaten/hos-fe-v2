"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { useLang } from "./Lang";
import { Wordmark } from "./Logo";

const SEEN = "bonne-saison-coming-soon";

/**
 * "Opening soon", shown once per visit (per browser tab) over whichever page the visitor lands on.
 * Temporary: gone once the shop is open (isShopOpen, _lib/data.ts). A native dialog, so the focus trap, Esc
 * and the return of focus are the browser's. It is opened from an effect, so search engines read
 * the page without it.
 */
export default function ComingSoon() {
  const { t } = useLang();
  const c = t.comingSoon;
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    // Someone paying for or following an order is not the audience
    if (/\/(dat-hang|thanh-toan|tra-cuu|order|pay|track)(\/|$)/.test(window.location.pathname)) return;
    try {
      if (sessionStorage.getItem(SEEN)) return;
    } catch {
      // Storage blocked: show it, it only costs a click
    }
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  const remember = () => {
    try {
      sessionStorage.setItem(SEEN, "1");
    } catch {}
  };
  const close = () => ref.current?.close();

  return (
    <dialog ref={ref} className="rs-soon" aria-labelledby="rs-soon-title" onClose={remember} onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="relative px-6 pb-10 pt-14 text-center sm:px-12 sm:pb-12 sm:pt-16">
        <button type="button" onClick={close} aria-label={c.close} className="absolute right-3 top-3 p-2.5">
          <X size={20} strokeWidth={1.75} />
        </button>
        <Wordmark className="mx-auto h-auto w-40" />
        <h2 id="rs-soon-title" className="rs-display rs-h2 mt-9">{c.title}</h2>
        <p className="mx-auto mt-4 max-w-[34ch] text-[var(--rs-ink-soft)]">{c.text}</p>
        <button type="button" onClick={close} className="rs-btn mt-8">{c.cta}</button>
      </div>
    </dialog>
  );
}

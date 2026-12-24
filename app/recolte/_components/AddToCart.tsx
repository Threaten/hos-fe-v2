"use client";

import { useState } from "react";
import { useCart, QtyControl, type CartLine } from "./Cart";
import { vnd } from "../_lib/format";
import { useLang, useShopOpen } from "./Lang";

type Item = Omit<CartLine, "qty">;

/** The small "+ Giỏ" on a product card */
export function QuickAdd({ item, soldOut }: { item: Item; soldOut?: boolean }) {
  const cart = useCart();
  const { t } = useLang();
  const shopOpen = useShopOpen();
  if (!shopOpen) return null; // the tile already says it is not on sale yet
  if (soldOut) return <span className="text-sm text-[var(--rs-ink-faint)]">{t.cart.soldOutShort}</span>;
  return (
    <button
      type="button"
      onClick={() => cart.add(item)}
      className="shrink-0 whitespace-nowrap rounded-full border-[1.5px] border-[var(--rs-red)] px-3 py-1 text-[0.75rem] font-semibold uppercase tracking-[0.04em] text-[var(--rs-red)] transition-colors hover:bg-[var(--rs-red)] hover:text-[var(--rs-on-red)]"
      aria-label={t.cart.quickAddAria(item.name)}
    >
      {t.cart.quickAdd}
    </button>
  );
}

/** Quantity and the big button on a product page */
export function AddToCart({ item, soldOut, preorder }: { item: Item; soldOut?: boolean; preorder?: boolean }) {
  const cart = useCart();
  const [qty, setQty] = useState(1);
  const { lang, t } = useLang();
  const shopOpen = useShopOpen();
  if (!shopOpen)
    return (
      <div className="rounded-[8px] border border-[var(--rs-line)] p-5">
        <p className="font-semibold">{t.comingSoon.tag}</p>
        <p className="mt-1 text-[var(--rs-ink-soft)]">{t.comingSoon.text}</p>
      </div>
    );
  if (soldOut)
    return (
      <div className="rounded-[8px] border border-[var(--rs-line)] p-5 text-[var(--rs-ink-soft)]">
        {t.cart.soldOutLong}
      </div>
    );
  return (
    <div className="flex flex-wrap items-center gap-4">
      <QtyControl value={qty} onChange={(n) => setQty(Math.max(1, n))} label={item.name} />
      <button type="button" className="rs-btn flex-1 sm:flex-none sm:min-w-[260px]" onClick={() => cart.add(item, qty)}>
        {preorder ? t.cart.preorder : t.cart.add} · {vnd(item.price * qty, lang)}
      </button>
    </div>
  );
}

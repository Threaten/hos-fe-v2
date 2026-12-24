"use client";

import type { CSSProperties } from "react";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { X, Minus, Plus } from "lucide-react";
import Logo from "./Logo";
import { vnd } from "../_lib/format";
import { useLang, useShopOpen } from "./Lang";

/**
 * The basket, kept in the browser (localStorage) so it survives a reload. Prices here are only
 * for showing: the CMS works out the real total when the order is placed.
 */
export interface CartLine {
  id: string;
  slug: string;
  name: string;
  price: number;
  size?: string | null;
  color?: string | null;
  image?: string | null;
  kind?: "jar" | "bottle" | "box";
  qty: number;
}

type Cart = {
  lines: CartLine[];
  count: number;
  subtotal: number;
  ready: boolean;
  add: (line: Omit<CartLine, "qty">, qty?: number) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
  replace: (lines: CartLine[]) => void;
  open: boolean;
  setOpen: (open: boolean) => void;
};

const KEY = "recolte-cart-v1";
const MAX = 50;
const CartContext = createContext<Cart | null>(null);

export function useCart(): Cart {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart outside CartProvider");
  return ctx;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "[]");
      if (Array.isArray(saved)) setLines(saved.filter((l) => l?.id && l.qty > 0));
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(lines));
  }, [lines, ready]);

  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const add = useCallback((line: Omit<CartLine, "qty">, qty = 1) => {
    setLines((prev) => {
      const found = prev.find((l) => l.id === line.id);
      if (found) return prev.map((l) => (l.id === line.id ? { ...l, ...line, qty: Math.min(MAX, l.qty + qty) } : l));
      return [...prev, { ...line, qty: Math.min(MAX, qty) }];
    });
    setOpen(true);
  }, []);

  const setQty = useCallback((id: string, qty: number) => {
    setLines((prev) => (qty <= 0 ? prev.filter((l) => l.id !== id) : prev.map((l) => (l.id === id ? { ...l, qty: Math.min(MAX, qty) } : l))));
  }, []);

  const value = useMemo<Cart>(
    () => ({
      lines,
      ready,
      count: lines.reduce((s, l) => s + l.qty, 0),
      subtotal: lines.reduce((s, l) => s + l.qty * l.price, 0),
      add,
      setQty,
      remove: (id) => setLines((prev) => prev.filter((l) => l.id !== id)),
      clear: () => setLines([]),
      replace: setLines,
      open,
      setOpen,
    }),
    [lines, ready, add, setQty, open],
  );

  return (
    <CartContext.Provider value={value}>
      {children}
      {open && <CartDrawer />}
    </CartContext.Provider>
  );
}

export function LineThumb({ line, className }: { line: Pick<CartLine, "image" | "color" | "name" | "kind">; className?: string }) {
  return (
    <div className={`rs-tile @container grid place-items-center ${className ?? ""}`} style={{ "--tint": line.color || undefined } as CSSProperties}>
      {line.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={line.image} alt="" className="h-full w-full object-cover" />
      ) : (
        <span className="rs-mark" role="img" aria-label={line.name} />
      )}
    </div>
  );
}

export function QtyControl({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  const { t } = useLang();
  return (
    <div className="rs-qty" role="group" aria-label={t.cart.qty(label)}>
      <button type="button" onClick={() => onChange(value - 1)} aria-label={t.cart.less}>
        <Minus size={14} />
      </button>
      <span aria-live="polite">{value}</span>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= MAX} aria-label={t.cart.more}>
        <Plus size={14} />
      </button>
    </div>
  );
}

function CartDrawer() {
  const cart = useCart();
  const { lang, t, href } = useLang();
  const shopOpen = useShopOpen();
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={t.cart.title}>
      <button className="rs-fade-enter absolute inset-0 bg-[#3a1210]/40" aria-label={t.cart.close} onClick={() => cart.setOpen(false)} />
      <aside className="rs-drawer-enter absolute right-0 top-0 flex h-full w-full max-w-[440px] flex-col bg-[var(--rs-paper)]">
        <div className="flex items-center justify-between border-b border-[var(--rs-line)] px-6 py-5">
          <p className="rs-display text-2xl">
            {t.cart.title} <span className="text-[var(--rs-ink-faint)]">({cart.count})</span>
          </p>
          <button onClick={() => cart.setOpen(false)} aria-label={t.cart.closeShort} className="-mr-2 p-2">
            <X size={20} />
          </button>
        </div>

        {cart.lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 px-8 text-center">
            <Logo className="w-12" title="" />
            <p className="rs-display text-2xl">{t.cart.empty}</p>
            <p className="text-[var(--rs-ink-soft)]">{t.cart.emptyText}</p>
            <Link href={href("/san-pham")} className="rs-btn" onClick={() => cart.setOpen(false)}>
              {t.cart.browse}
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-[var(--rs-line)] overflow-y-auto px-6">
              {cart.lines.map((l) => (
                <li key={l.id} className="flex gap-4 py-5">
                  <LineThumb line={l} className="h-24 w-20 shrink-0" />
                  <div className="flex flex-1 flex-col gap-2">
                    <div className="flex justify-between gap-3">
                      <Link href={href(`/san-pham/${l.slug}`)} onClick={() => cart.setOpen(false)} className="rs-display text-lg leading-tight hover:text-[var(--rs-jam)]">
                        {l.name}
                      </Link>
                      <button onClick={() => cart.remove(l.id)} className="text-xs text-[var(--rs-ink-faint)] underline underline-offset-4">
                        {t.cart.remove}
                      </button>
                    </div>
                    {l.size && <p className="text-sm text-[var(--rs-ink-faint)]">{l.size}</p>}
                    <div className="mt-auto flex items-center justify-between">
                      <QtyControl value={l.qty} onChange={(n) => cart.setQty(l.id, n)} label={l.name} />
                      <span className="tabular-nums">{vnd(l.price * l.qty, lang)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="space-y-4 border-t border-[var(--rs-line)] px-6 py-6">
              <div className="flex justify-between text-lg">
                <span>{t.cart.subtotal}</span>
                <span className="tabular-nums">{vnd(cart.subtotal, lang)}</span>
              </div>
              <p className="text-sm text-[var(--rs-ink-faint)]">{t.cart.shippingLater}</p>
              {shopOpen ? (
                <Link href={href("/gio-hang")} className="rs-btn w-full" onClick={() => cart.setOpen(false)}>
                  {t.cart.checkout}
                </Link>
              ) : (
                <button type="button" className="rs-btn w-full" disabled>
                  {t.comingSoon.locked}
                </button>
              )}
            </div>
          </>
        )}
      </aside>
    </div>
  );
}

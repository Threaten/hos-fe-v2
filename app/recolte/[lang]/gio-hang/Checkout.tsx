"use client";

import { isPhone } from "@/app/utils/guestDetails";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useCart, LineThumb, QtyControl, type CartLine } from "../../_components/Cart";
import { vnd } from "../../_lib/format";
import { SHOP_OPEN } from "../../_lib/launch";
import { rememberOrder } from "../../_lib/orders";
import type { PaymentMethod } from "../../_lib/data";
import { useLang } from "../../_components/Lang";
import { MethodMark } from "../../_components/MethodMark";
import ServiceNotes from "../../_components/ServiceNotes";

type Fresh = Omit<CartLine, "qty"> & { soldOut: boolean };
type Settings = {
  shippingFee: number;
  freeShippingFrom: number;
  shippingNote: string | null;
  pickupAddress: string | null;
  methods: PaymentMethod[];
  sandbox: boolean;
};

export default function Checkout({ products, checkout }: { products: Fresh[]; checkout: Settings }) {
  const cart = useCart();
  const router = useRouter();
  const { lang, t, href } = useLang();
  const c = t.checkout;
  const money = (n: number) => vnd(n, lang);
  const [delivery, setDelivery] = useState<"delivery" | "pickup">("delivery");
  const [payment, setPayment] = useState<PaymentMethod>(checkout.methods[0] ?? "cod");
  const online = payment !== "cod" && payment !== "bank";
  const [gift, setGift] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Bring the basket up to date with the shop: today's prices, and drop what is gone or sold out
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const [dropped, setDropped] = useState<string[]>([]);
  useEffect(() => {
    if (!cart.ready) return;
    const gone: string[] = [];
    const next = cart.lines.flatMap((l) => {
      const p = byId.get(l.id);
      if (!p || p.soldOut) {
        gone.push(l.name);
        return [];
      }
      return [{ ...l, ...p, qty: l.qty }];
    });
    const changed = gone.length || next.some((l, i) => l.price !== cart.lines[i]?.price || l.image !== cart.lines[i]?.image);
    if (changed) {
      setDropped(gone);
      cart.replace(next.map(({ soldOut: _s, ...l }) => l as CartLine));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart.ready, byId]);

  const free = checkout.freeShippingFrom > 0 && cart.subtotal >= checkout.freeShippingFrom;
  const shipping = delivery === "pickup" || free ? 0 : checkout.shippingFee;
  const total = cart.subtotal + shipping;
  const toFree = checkout.freeShippingFrom > 0 ? checkout.freeShippingFrom - cart.subtotal : 0;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    const get = (k: string) => String(form.get(k) ?? "").trim();
    if (!isPhone(get("phone"))) {
      setError(c.badPhone);
      return;
    }
    setSending(true);
    try {
      const res = await fetch("/api/recolte/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: get("name"),
          phone: get("phone"),
          email: get("email"),
          deliveryMethod: delivery,
          address: get("address"),
          city: get("city"),
          deliveryDate: get("date"),
          paymentMethod: payment,
          lang,
          gift,
          giftMessage: get("giftMessage"),
          note: get("note"),
          website: get("website"),
          items: cart.lines.map((l) => ({ id: l.id, qty: l.qty })),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || c.failed);
      rememberOrder(json.code, json.token);
      cart.clear();
      router.push(href(json.next === "simulate" ? `/thanh-toan/${json.code}` : `/dat-hang/${json.code}`));
    } catch (err) {
      setError(err instanceof Error ? err.message : c.failed);
      setSending(false);
    }
  }

  if (!cart.ready) return <div className="rs-wrap min-h-[60vh]" />;

  if (!cart.lines.length)
    return (
      <div className="rs-wrap flex min-h-[60vh] flex-col items-center justify-center py-24 text-center">
        <p className="rs-eyebrow mb-4">{t.cart.title}</p>
        <h1 className="rs-display rs-h2">{t.cart.empty}</h1>
        {dropped.length > 0 && <p className="mt-4 text-[var(--rs-ink-soft)]">{c.dropped(dropped.join(", "))}</p>}
        <Link href={href("/san-pham")} className="rs-btn mt-10">
          {c.emptyCta}
        </Link>
      </div>
    );

  return (
    <div className="rs-wrap pb-[var(--rs-section)] pt-12">
      <p className="rs-eyebrow mb-4">{c.eyebrow}</p>
      <h1 className="rs-display rs-h2 mb-12">
        {c.yourCart} <span className="text-[var(--rs-ink-faint)]">· {c.items(cart.count)}</span>
      </h1>

      <form onSubmit={submit} className="grid gap-12 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
        {/* Closed: nobody should type their address into a form that goes nowhere */}
        {!SHOP_OPEN ? (
          <div className="self-start rounded-[12px] border border-[var(--rs-line)] p-6 sm:p-10">
            <h2 className="rs-display rs-h2">{t.comingSoon.locked}</h2>
            <p className="rs-lead mt-4 max-w-[46ch]">{t.comingSoon.lockedText}</p>
            <Link href={href("/san-pham")} className="rs-btn rs-btn--ghost mt-8">
              {c.emptyCta}
            </Link>
          </div>
        ) : (
        <div className="space-y-12">
          <Fieldset title={c.recipient} n={1}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={c.name} name="name" required autoComplete="name" />
              <Field label={c.phone} name="phone" required type="tel" autoComplete="tel" inputMode="tel" />
              <Field label={c.email} name="email" type="email" autoComplete="email" className="sm:col-span-2" />
            </div>
          </Fieldset>

          <Fieldset title={c.receive} n={2}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Choice name="delivery" checked={delivery === "delivery"} onChange={() => setDelivery("delivery")} title={c.deliver} text={free ? c.free : money(checkout.shippingFee)} />
              {checkout.pickupAddress && (
                <Choice name="delivery" checked={delivery === "pickup"} onChange={() => setDelivery("pickup")} title={c.pickup} text={checkout.pickupAddress} />
              )}
            </div>
            {delivery === "delivery" && (
              <div className="mt-4 grid gap-4 sm:grid-cols-[2fr_1fr]">
                <Field label={c.address} name="address" required autoComplete="street-address" />
                <Field label={c.city} name="city" defaultValue={c.cityDefault} autoComplete="address-level1" />
              </div>
            )}
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label={c.date} name="date" placeholder={c.datePlaceholder} />
            </div>
            {checkout.shippingNote && <p className="mt-3 text-sm text-[var(--rs-ink-faint)]">{checkout.shippingNote}</p>}
          </Fieldset>

          <Fieldset title={c.payment} n={3}>
            <div className="grid gap-3 sm:grid-cols-2">
              {checkout.methods.map((m) => (
                <Choice
                  key={m}
                  name="payment"
                  checked={payment === m}
                  onChange={() => setPayment(m)}
                  title={t.method[m].title}
                  text={t.method[m].text}
                  mark={<MethodMark method={m} />}
                />
              ))}
            </div>
            {checkout.sandbox && (online || payment === "bank") && (
              <p className="mt-3 flex items-start gap-2 rounded-lg bg-[var(--rs-paper-2)] p-3 text-sm text-[var(--rs-ink-soft)]">
                <span className="rs-tag shrink-0 !py-0.5 text-[0.6875rem]">Sandbox</span>
                {c.sandbox}
              </p>
            )}
          </Fieldset>

          <Fieldset title={c.more} n={4}>
            <label className="rs-choice">
              <input type="checkbox" checked={gift} onChange={(e) => setGift(e.target.checked)} />
              <span>
                <span className="block font-medium">{c.gift}</span>
                <span className="text-sm text-[var(--rs-ink-soft)]">{c.giftText}</span>
              </span>
            </label>
            {gift && (
              <div className="rs-field mt-4">
                <label htmlFor="giftMessage">{c.giftMessage}</label>
                <textarea id="giftMessage" name="giftMessage" rows={3} maxLength={300} className="rs-input" />
              </div>
            )}
            <div className="rs-field mt-4">
              <label htmlFor="note">{c.note}</label>
              <textarea id="note" name="note" rows={2} maxLength={500} className="rs-input" />
            </div>
            <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
          </Fieldset>
        </div>
        )}

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-[12px] bg-[var(--rs-cream)] p-6 sm:p-8">
            <p className="rs-display mb-2 text-2xl">{c.order}</p>
            {dropped.length > 0 && (
              <p className="mb-2 rounded-lg bg-[var(--rs-paper-2)] p-3 text-sm">{c.dropped(dropped.join(", "))}</p>
            )}
            <ul className="divide-y divide-[var(--rs-line)]">
              {cart.lines.map((l) => (
                <li key={l.id} className="flex gap-4 py-4">
                  <LineThumb line={l} className="h-20 w-16 shrink-0" />
                  <div className="flex flex-1 flex-col gap-2">
                    <div className="flex justify-between gap-3">
                      <span className="rs-display leading-tight">{l.name}</span>
                      <span className="whitespace-nowrap tabular-nums">{money(l.price * l.qty)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <QtyControl value={l.qty} onChange={(n) => cart.setQty(l.id, n)} label={l.name} />
                      <button type="button" onClick={() => cart.remove(l.id)} className="text-xs text-[var(--rs-ink-faint)] underline underline-offset-4">
                        {t.cart.remove}
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <dl className="space-y-2 border-t border-[var(--rs-line)] pt-4 text-[0.9375rem]">
              <Row k={c.subtotal} v={money(cart.subtotal)} />
              <Row k={c.shipping} v={shipping ? money(shipping) : c.free} />
              {delivery === "delivery" && toFree > 0 && <p className="text-sm text-[var(--rs-leaf)]">{c.toFree(money(toFree))}</p>}
              <div className="flex justify-between border-t border-[var(--rs-line)] pt-3 text-xl">
                <dt>{c.total}</dt>
                <dd className="tabular-nums">{money(total)}</dd>
              </div>
            </dl>
            {error && (
              <p role="alert" className="mt-4 rounded-lg bg-[color-mix(in_oklab,var(--rs-red)_10%,var(--rs-paper))] p-3 text-sm text-[var(--rs-jam-deep)]">
                {error}
              </p>
            )}
            <button type="submit" className="rs-btn mt-6 w-full" disabled={sending || !SHOP_OPEN}>
              {!SHOP_OPEN ? t.comingSoon.locked : sending ? c.sending : online ? c.placePay(money(total)) : c.place(money(total))}
            </button>
            {SHOP_OPEN && <p className="mt-3 text-center text-xs text-[var(--rs-ink-faint)]">{c.confirmNote}</p>}
            <ServiceNotes lang={lang} cod={checkout.methods.includes("cod")} className="mt-6" />
            <p className="mt-4 text-xs leading-relaxed text-[var(--rs-ink-faint)]">
              {t.policies.agree[0]}
              <Link href={href("/chinh-sach/dieu-khoan")} className="rs-link">{t.policies.agree[1]}</Link>
              {t.policies.agree[2]}
              <Link href={href("/chinh-sach/bao-mat")} className="rs-link">{t.policies.agree[3]}</Link>
              {t.policies.agree[4]}
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}

function Fieldset({ title, n, children }: { title: string; n: number; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-5 flex items-center gap-3">
        <span className="grid size-7 place-items-center rounded-[8px] bg-[var(--rs-ink)] text-sm font-medium tabular-nums text-[var(--rs-cream)]">{n}</span>
        <span className="rs-display text-2xl">{title}</span>
      </legend>
      {children}
    </fieldset>
  );
}

function Field({ label, name, className = "", ...rest }: { label: string; name: string; className?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={`rs-field ${className}`}>
      <label htmlFor={name}>{label}</label>
      <input id={name} name={name} className="rs-input" {...rest} />
    </div>
  );
}

function Choice({
  name,
  checked,
  onChange,
  title,
  text,
  mark,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  title: string;
  text: string;
  mark?: React.ReactNode;
}) {
  return (
    <label className="rs-choice">
      <input type="radio" name={name} checked={checked} onChange={onChange} />
      <span className="flex-1">
        <span className="flex items-center justify-between gap-2 font-medium">
          {title}
          {mark}
        </span>
        <span className="text-sm text-[var(--rs-ink-soft)]">{text}</span>
      </span>
    </label>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-[var(--rs-ink-soft)]">{k}</dt>
      <dd className="tabular-nums">{v}</dd>
    </div>
  );
}

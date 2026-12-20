"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { dateLabel, vnd } from "../../_lib/format";
import { fetchOrder, rememberedOrders, tokenFor, type PublicOrder } from "../../_lib/orders";
import { useLang } from "../../_components/Lang";

/** Look an order up by its number and phone number (any device), or open one ordered on this device */
export default function Track({ initialCode }: { initialCode: string }) {
  const { lang, t, href } = useLang();
  const k = t.track;
  const [code, setCode] = useState(initialCode);
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<PublicOrder | null>(null);
  const [state, setState] = useState<"idle" | "looking" | "missing">("idle");
  const [recent, setRecent] = useState<string[]>([]);

  async function look(c: string, by: { token?: string | null; phone?: string }) {
    setState("looking");
    const found = await fetchOrder(c.trim().toUpperCase(), by);
    setOrder(found);
    setState(found ? "idle" : "missing");
  }

  useEffect(() => {
    setRecent(rememberedOrders().map((o) => o.code));
    // an order placed on this device opens straight away
    const tk = initialCode && tokenFor(initialCode);
    if (tk) look(initialCode, { token: tk });
  }, [initialCode]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    look(c, { phone, token: tokenFor(c) });
  }

  const steps = order?.deliveryMethod === "pickup" ? k.pickupSteps : k.steps;
  const reached = order ? { new: 0, confirmed: 1, shipping: 2, done: 3, cancelled: -1 }[order.status] : -1;

  return (
    <div className="rs-wrap grid gap-14 pb-[var(--rs-section)] pt-14 md:pt-20 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
      <div>
        <p className="rs-eyebrow mb-6">{k.eyebrow}</p>
        <h1 className="rs-display rs-h2">
          {k.title[0]}
          {k.title[1]}
        </h1>
        <p className="rs-lead mt-6">{k.text}</p>
        <form onSubmit={submit} className="mt-10 grid gap-4">
          <div className="rs-field">
            <label htmlFor="track-code">{k.code}</label>
            <input id="track-code" className="rs-input uppercase" value={code} onChange={(e) => setCode(e.target.value)} placeholder="BS-XXXXXX" required maxLength={12} autoComplete="off" />
          </div>
          <div className="rs-field">
            <label htmlFor="track-phone">{k.phone}</label>
            <input id="track-phone" className="rs-input" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required={!tokenFor(code.trim().toUpperCase())} autoComplete="tel" />
          </div>
          <button type="submit" className="rs-btn justify-self-start" disabled={state === "looking"}>
            {state === "looking" ? k.looking : k.submit}
          </button>
          {state === "missing" && (
            <p role="alert" className="rounded-lg bg-[color-mix(in_oklab,var(--rs-red)_10%,var(--rs-paper))] p-3 text-sm text-[var(--rs-jam-deep)]">
              {k.notFound}
            </p>
          )}
        </form>
        {recent.length > 0 && (
          <div className="mt-10">
            <p className="rs-eyebrow mb-3">{k.recent}</p>
            <ul className="flex flex-wrap gap-2">
              {recent.map((c) => (
                <li key={c}>
                  <button
                    type="button"
                    onClick={() => {
                      setCode(c);
                      look(c, { token: tokenFor(c) });
                    }}
                    className="rounded-[8px] border border-[var(--rs-line)] px-4 py-1.5 text-sm tabular-nums transition-colors hover:border-[var(--rs-ink)]"
                  >
                    {c}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {order && (
        <section className="self-start rounded-[12px] bg-[var(--rs-cream)] p-6 sm:p-8" aria-live="polite">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <p className="rs-display text-2xl">{order.code}</p>
            <p className="text-sm text-[var(--rs-ink-faint)]">{k.placed(dateLabel(order.createdAt, lang))}</p>
          </div>

          {order.status === "cancelled" ? (
            <p className="mt-6 rounded-lg bg-[var(--rs-paper-2)] p-4 text-[var(--rs-ink-soft)]">{k.cancelled}</p>
          ) : (
            <ol className="mt-8 grid grid-cols-4 gap-2">
              {steps.map((s, i) => (
                <li key={s} className="flex flex-col gap-3">
                  <span className={`h-1.5 rounded-full ${i <= reached ? "bg-[var(--rs-jam)]" : "bg-[var(--rs-line)]"}`} />
                  <span className={`flex items-start gap-1 text-[0.8125rem] leading-snug ${i <= reached ? "" : "text-[var(--rs-ink-faint)]"}`}>
                    {i <= reached && <Check size={14} className="mt-0.5 shrink-0 text-[var(--rs-jam)]" />}
                    {s}
                  </span>
                </li>
              ))}
            </ol>
          )}

          <dl className="mt-8 grid grid-cols-[8rem_1fr] gap-y-3 border-t border-[var(--rs-line)] pt-6 text-[0.9375rem]">
            <dt className="text-[var(--rs-ink-faint)]">{k.payment}</dt>
            <dd>
              {t.method[order.paymentMethod]?.title} · <span className={order.paymentStatus === "paid" ? "text-[var(--rs-leaf)]" : ""}>{t.paymentStatus[order.paymentStatus]}</span>
            </dd>
          </dl>

          <ul className="mt-6 divide-y divide-[var(--rs-line)] border-t border-[var(--rs-line)]">
            {order.items.map((i, n) => (
              <li key={n} className="flex justify-between gap-4 py-3">
                <span>
                  {i.quantity} × {(lang === "en" && i.nameEn) || i.name}
                </span>
                <span className="tabular-nums">{vnd(i.lineTotal, lang)}</span>
              </li>
            ))}
          </ul>
          <div className="flex justify-between border-t border-[var(--rs-line)] pt-4 text-xl">
            <span>{t.thanks.total}</span>
            <span className="tabular-nums">{vnd(order.total, lang)}</span>
          </div>
          {order.canPay !== undefined && (
            <Link href={href(`/dat-hang/${order.code}`)} className="rs-link mt-6 inline-block text-sm">
              {t.pay.back}
            </Link>
          )}
        </section>
      )}
    </div>
  );
}

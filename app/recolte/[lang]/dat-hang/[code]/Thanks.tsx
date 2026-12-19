"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { vnd } from "../../../_lib/format";
import { fetchOrder, payOrder, tokenFor, type PublicOrder } from "../../../_lib/orders";
import type { PaymentMethod } from "../../../_lib/data";
import Logo from "../../../_components/Logo";
import { useLang } from "../../../_components/Lang";
import { MethodMark } from "../../../_components/MethodMark";

/**
 * After an order: thanks, what was ordered, and how payment stands. The order is read from the
 * CMS with the token this device got when ordering, so a payment made a moment ago shows here.
 */
export default function Thanks({
  code,
  bank,
  contact,
}: {
  code: string;
  bank: { bankId: string; accountNumber: string; accountName: string } | null;
  contact: { phone: string | null; zalo: string | null };
}) {
  const { lang, t, href } = useLang();
  const router = useRouter();
  const money = (n: number) => vnd(n, lang);
  const [order, setOrder] = useState<PublicOrder | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const tk = tokenFor(code);
    setToken(tk);
    if (!tk) {
      setLoaded(true);
      return;
    }
    fetchOrder(code, { token: tk })
      .then(setOrder)
      .finally(() => setLoaded(true));
  }, [code]);

  async function act(body: { method?: PaymentMethod; result?: "paid" | "failed" | "cancelled" }) {
    if (!token) return;
    setBusy(true);
    const next = await payOrder(code, token, body);
    if (next) setOrder(next);
    setBusy(false);
    if (next && body.method && next.next === "simulate") router.push(href(`/thanh-toan/${code}`));
  }

  const paid = order?.paymentStatus === "paid";
  const method = order ? t.method[order.paymentMethod]?.title ?? order.paymentMethod : "";
  const qr =
    order?.paymentMethod === "bank" && !paid && bank?.bankId
      ? `https://img.vietqr.io/image/${encodeURIComponent(bank.bankId)}-${encodeURIComponent(bank.accountNumber)}-compact2.png?amount=${order.total}&addInfo=${encodeURIComponent(code)}&accountName=${encodeURIComponent(bank.accountName)}`
      : null;

  return (
    <div className="rs-wrap grid gap-14 pb-[var(--rs-section)] pt-14 lg:grid-cols-[1fr_1fr] lg:gap-20">
      <div>
        <Logo className="mb-8 w-12" title="" />
        <p className="rs-eyebrow mb-4">{t.thanks.order(code)}</p>
        <h1 className="rs-display rs-h2">
          {t.thanks.title(order?.firstName ?? "")}
          <br />
          {paid ? t.thanks.paidTitle : t.thanks.received}
        </h1>
        <p className="rs-lead mt-6">{t.thanks.text(code)}</p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href={href("/san-pham")} className="rs-btn">
            {t.thanks.continue}
          </Link>
          <Link href={href(`/tra-cuu?code=${code}`)} className="rs-btn rs-btn--ghost">
            {t.thanks.track}
          </Link>
          {contact.zalo && (
            <a href={`https://zalo.me/${contact.zalo.replace(/\D/g, "")}`} className="rs-btn rs-btn--ghost">
              {t.thanks.zalo}
            </a>
          )}
        </div>
      </div>

      {loaded && !order && (
        <div className="self-start rounded-[12px] bg-[var(--rs-cream)] p-6 text-[var(--rs-ink-soft)] sm:p-8">
          <p>{t.thanks.noDetails}</p>
          <Link href={href(`/tra-cuu?code=${code}`)} className="rs-link mt-4 inline-block">
            {t.nav.track}
          </Link>
        </div>
      )}

      {order && (
        <div className="self-start rounded-[12px] bg-[var(--rs-cream)] p-6 sm:p-8">
          <div className="mb-2 flex flex-wrap gap-2">
            <span className="rs-tag">{t.orderStatus[order.status]}</span>
            <span className={`rs-tag ${paid ? "text-[var(--rs-leaf)]" : order.paymentStatus === "failed" ? "text-[var(--rs-jam)]" : ""}`}>
              {paid && <Check size={13} />} {t.paymentStatus[order.paymentStatus]}
            </span>
          </div>
          <ul className="divide-y divide-[var(--rs-line)]">
            {order.items.map((i, n) => (
              <li key={n} className="flex justify-between gap-4 py-3">
                <span>
                  {i.quantity} × {(lang === "en" && i.nameEn) || i.name}
                </span>
                <span className="tabular-nums">{money(i.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-2 space-y-2 border-t border-[var(--rs-line)] pt-4">
            <div className="flex justify-between text-[var(--rs-ink-soft)]">
              <dt>{t.thanks.shipping}</dt>
              <dd>{order.shipping ? money(order.shipping) : t.thanks.free}</dd>
            </div>
            <div className="flex justify-between text-xl">
              <dt>{t.thanks.total}</dt>
              <dd className="tabular-nums">{money(order.total)}</dd>
            </div>
          </dl>

          <div className="mt-8 border-t border-[var(--rs-line)] pt-6">
            {paid ? (
              <p className="flex items-center gap-2 text-[var(--rs-leaf)]">
                <Check size={18} /> {t.thanks.paidOn(method)} {order.simulated && <span className="text-sm text-[var(--rs-ink-faint)]">{t.thanks.simulated}</span>}
              </p>
            ) : order.paymentMethod === "cod" ? (
              <p className="text-sm text-[var(--rs-ink-soft)]">{t.thanks.cod}</p>
            ) : order.paymentStatus === "failed" ? (
              <div>
                <p className="text-sm text-[var(--rs-ink-soft)]">{t.thanks.failedText}</p>
                <div className="mt-4 grid gap-2">
                  {(order.methods ?? []).map((m) => (
                    <button
                      key={m}
                      type="button"
                      disabled={busy}
                      onClick={() => (m === order.paymentMethod && order.next === "simulate" ? router.push(href(`/thanh-toan/${code}`)) : act({ method: m }))}
                      className="rs-choice w-full text-left"
                    >
                      <span className="flex flex-1 items-center justify-between gap-2">
                        <span>
                          <span className="block font-medium">{m === order.paymentMethod ? t.thanks.payAgain : t.method[m].title}</span>
                          <span className="text-sm text-[var(--rs-ink-soft)]">{t.method[m].text}</span>
                        </span>
                        <MethodMark method={m} />
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : order.paymentMethod === "bank" ? (
              <div>
                <p className="rs-display text-xl">{t.thanks.transfer}</p>
                <p className="mt-1 text-sm text-[var(--rs-ink-soft)]">{t.thanks.transferText(code)}</p>
                {qr ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={qr} alt={t.thanks.qrAlt(code)} className="mx-auto mt-5 w-full max-w-[280px] rounded-xl bg-white p-2" />
                ) : (
                  <p className="mt-4 rounded-lg bg-[var(--rs-paper-2)] p-3 text-sm text-[var(--rs-ink-soft)]">{t.thanks.noAccount}</p>
                )}
                {bank && (
                  <p className="mt-4 text-center text-sm">
                    {bank.bankId} · {bank.accountNumber}
                    <br />
                    {bank.accountName}
                  </p>
                )}
                {order.simulated && order.canPay && (
                  <button type="button" disabled={busy} onClick={() => act({ result: "paid" })} className="rs-btn rs-btn--ghost mt-6 w-full">
                    <span className="rs-tag !py-0.5 text-[0.6875rem]">Sandbox</span> {t.thanks.simulateBank}
                  </button>
                )}
              </div>
            ) : (
              order.canPay && (
                <Link href={href(`/thanh-toan/${code}`)} className="rs-btn w-full">
                  {t.thanks.payNow(method)} · {money(order.total)}
                </Link>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}

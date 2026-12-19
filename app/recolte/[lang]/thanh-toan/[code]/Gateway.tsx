"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Lock } from "lucide-react";
import { vnd } from "../../../_lib/format";
import { fetchOrder, payOrder, tokenFor, type PublicOrder } from "../../../_lib/orders";
import { useLang } from "../../../_components/Lang";
import { MethodMark } from "../../../_components/MethodMark";

/**
 * The practice payment page: stands in for MoMo, ZaloPay, VNPay and card gateways until one is
 * connected (be/src/collections/Recolte/payments.ts). It looks like a payment step, says plainly
 * that it is a simulation, and lets the buyer pick the outcome. Nothing typed here is sent.
 */
export default function Gateway({ code }: { code: string }) {
  const { lang, t, href } = useLang();
  const p = t.pay;
  const router = useRouter();
  const [order, setOrder] = useState<PublicOrder | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    const tk = tokenFor(code);
    setToken(tk);
    if (!tk) return setLoaded(true);
    fetchOrder(code, { token: tk })
      .then(setOrder)
      .finally(() => setLoaded(true));
  }, [code]);

  async function finish(result: "paid" | "failed" | "cancelled") {
    if (!token) return;
    setBusy(result);
    await payOrder(code, token, { result });
    router.push(href(`/dat-hang/${code}`));
  }

  if (!loaded) return <div className="rs-wrap min-h-[60vh]" />;

  if (!order || !token)
    return (
      <div className="rs-wrap flex min-h-[60vh] flex-col items-center justify-center py-24 text-center">
        <h1 className="rs-display rs-h2">{p.notFound}</h1>
        <p className="mt-4 max-w-md text-[var(--rs-ink-soft)]">{p.notFoundText}</p>
        <Link href={href(`/tra-cuu?code=${code}`)} className="rs-btn mt-10">
          {t.nav.track}
        </Link>
      </div>
    );

  if (!order.canPay || order.next !== "simulate")
    return (
      <div className="rs-wrap flex min-h-[60vh] flex-col items-center justify-center py-24 text-center">
        <h1 className="rs-display rs-h2">{order.paymentStatus === "paid" ? p.alreadyPaid : t.paymentStatus[order.paymentStatus]}</h1>
        <Link href={href(`/dat-hang/${code}`)} className="rs-btn mt-10">
          {p.back}
        </Link>
      </div>
    );

  const method = order.paymentMethod;
  const name = t.method[method]?.title ?? method;

  return (
    <div className="rs-wrap flex justify-center pb-[var(--rs-section)] pt-10 md:pt-14">
      <div className="w-full max-w-[520px]">
        <div className="mb-4 flex items-start gap-3 rounded-xl border border-dashed border-[var(--rs-apricot)] bg-[#fbeedd] p-4 text-sm">
          <span className="rs-tag shrink-0 !border-[var(--rs-apricot)] !py-0.5 text-[0.6875rem] text-[#8a4b12]">Sandbox</span>
          <span>
            <strong className="font-semibold">{p.sandboxTag}.</strong> {p.sandboxText}
          </span>
        </div>

        <section className="overflow-hidden rounded-[12px] border border-[var(--rs-line)] bg-white shadow-[0_24px_60px_-30px_rgba(58,18,16,0.3)]">
          <header className="flex items-center justify-between gap-4 border-b border-[var(--rs-line)] bg-[var(--rs-paper-2)] px-6 py-4">
            <span className="flex items-center gap-2 font-medium">
              <MethodMark method={method} size={20} /> {name}
            </span>
            <span className="flex items-center gap-1 text-xs text-[var(--rs-ink-faint)]">
              <Lock size={12} /> {p.order(code)}
            </span>
          </header>

          <div className="px-6 py-6">
            <p className="text-sm text-[var(--rs-ink-faint)]">{p.merchant}</p>
            <p className="mt-1 text-sm text-[var(--rs-ink-soft)]">{p.amount}</p>
            <p className="rs-display text-[2.5rem] leading-tight tabular-nums">{vnd(order.total, lang)}</p>

            {method === "card" ? <CardForm /> : <DemoQr code={code} caption={p.scan(name)} note={p.demoQr} />}
          </div>

          <footer className="grid gap-3 border-t border-[var(--rs-line)] px-6 py-6">
            <button type="button" className="rs-btn w-full" disabled={!!busy} onClick={() => finish("paid")}>
              {busy === "paid" ? p.working : p.succeed}
            </button>
            <button type="button" className="rs-btn rs-btn--ghost w-full" disabled={!!busy} onClick={() => finish("failed")}>
              {busy === "failed" ? p.working : p.fail}
            </button>
            <button type="button" className="text-sm text-[var(--rs-ink-faint)] underline underline-offset-4" disabled={!!busy} onClick={() => finish("cancelled")}>
              {p.cancel}
            </button>
          </footer>
        </section>
      </div>
    </div>
  );

  function CardForm() {
    return (
      <div className="mt-6 grid gap-4">
        <div className="rs-field">
          <label htmlFor="cc-number">{p.cardNumber}</label>
          <input id="cc-number" className="rs-input tabular-nums" defaultValue="4111 1111 1111 1111" readOnly autoComplete="off" />
        </div>
        <div className="rs-field">
          <label htmlFor="cc-name">{p.cardName}</label>
          <input id="cc-name" className="rs-input" defaultValue="NGUYEN VAN A" readOnly autoComplete="off" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="rs-field">
            <label htmlFor="cc-exp">{p.cardExpiry}</label>
            <input id="cc-exp" className="rs-input" defaultValue="12/30" readOnly autoComplete="off" />
          </div>
          <div className="rs-field">
            <label htmlFor="cc-cvc">{p.cardCvc}</label>
            <input id="cc-cvc" className="rs-input" defaultValue="123" readOnly autoComplete="off" />
          </div>
        </div>
        <p className="text-xs text-[var(--rs-ink-faint)]">{p.cardNote}</p>
      </div>
    );
  }
}

/** A drawing that looks like a QR code, made from the order number. It cannot be scanned. */
function DemoQr({ code, caption, note }: { code: string; caption: string; note: string }) {
  const N = 25;
  const cells = useMemo(() => {
    let h = 2166136261;
    for (const ch of code) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    const out: [number, number][] = [];
    const finder = (x: number, y: number) => (x < 8 && y < 8) || (x >= N - 8 && y < 8) || (x < 8 && y >= N - 8);
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        if (finder(x, y)) continue;
        h = Math.imul(h ^ (x * 31 + y), 16777619);
        if ((h >>> 0) % 100 < 46) out.push([x, y]);
      }
    return out;
  }, [code]);
  const Finder = ({ x, y }: { x: number; y: number }) => (
    <g transform={`translate(${x} ${y})`}>
      <rect width="7" height="7" fill="#3a1210" />
      <rect x="1" y="1" width="5" height="5" fill="#fff" />
      <rect x="2" y="2" width="3" height="3" fill="#3a1210" />
    </g>
  );
  return (
    <figure className="mt-6 flex flex-col items-center">
      <p className="mb-3 text-sm">{caption}</p>
      <svg viewBox={`-2 -2 ${N + 4} ${N + 4}`} className="w-full max-w-[220px] rounded-lg border border-[var(--rs-line)] bg-white" role="img" aria-label={note} shapeRendering="crispEdges">
        {cells.map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="#3a1210" />
        ))}
        <Finder x={0} y={0} />
        <Finder x={N - 7} y={0} />
        <Finder x={0} y={N - 7} />
      </svg>
      <figcaption className="mt-2 text-xs text-[var(--rs-ink-faint)]">{note}</figcaption>
    </figure>
  );
}

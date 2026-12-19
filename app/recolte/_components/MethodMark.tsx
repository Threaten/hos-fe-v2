import { Banknote, CreditCard, Landmark, QrCode, Wallet } from "lucide-react";
import type { PaymentMethod } from "../_lib/data";

const ICON = { cod: Banknote, bank: Landmark, momo: Wallet, zalopay: Wallet, vnpay: QrCode, card: CreditCard };

/**
 * Logo files, once the shop has them from each provider's brand kit or merchant contract.
 * Put the file in public/recolte-payments/ and add its path here, e.g. momo: "/recolte-payments/momo.svg".
 * We do not redraw wallet or card brands ourselves: they are not ours to draw.
 */
const LOGO: Partial<Record<PaymentMethod, string>> = {};

/** What fits on a tile; the full name goes in the tooltip and for screen readers */
const SHORT: Record<PaymentMethod, string> = { cod: "COD", bank: "VietQR", momo: "MoMo", zalopay: "ZaloPay", vnpay: "VNPay", card: "Visa · MC" };

/** A small neutral icon for a way to pay */
export function MethodMark({ method, size = 18 }: { method: PaymentMethod; size?: number }) {
  const Icon = ICON[method] ?? Wallet;
  return <Icon size={size} strokeWidth={1.5} className="shrink-0 text-[var(--rs-ink-faint)]" aria-hidden />;
}

/**
 * A way to pay as a white tile, all the same size, like the payment marks at the foot of a shop:
 * the provider's logo when the file is there, its name until then.
 */
export function PaymentBadge({ method, label }: { method: PaymentMethod; label: string }) {
  const logo = LOGO[method];
  const Icon = ICON[method] ?? Wallet;
  return (
    <span
      className="flex h-12 w-[5.5rem] items-center justify-center rounded-[6px] bg-[#fdfcfa] px-2.5 text-center text-[0.75rem] font-semibold leading-tight text-[#2b2523]"
      title={label}
      role="img"
      aria-label={label}
    >
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt="" className="max-h-8 w-auto max-w-full mix-blend-multiply" />
      ) : (
        <span aria-hidden className="flex flex-col items-center gap-1">
          <Icon size={18} strokeWidth={1.75} />
          <span className="text-[0.625rem] font-semibold uppercase tracking-[0.04em]">{SHORT[method] ?? label}</span>
        </span>
      )}
    </span>
  );
}

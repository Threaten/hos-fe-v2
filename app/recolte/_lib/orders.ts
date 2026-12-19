/**
 * The buyer's side of an order, in the browser. Placing an order returns a private token; it is
 * kept here (localStorage) so this device can show the order, pay it or change how to pay it.
 * Any device can look an order up with its number and phone number (the track page).
 * The CMS decides what each answer holds: collections/Recolte/Orders.ts (publicView).
 */
import type { PaymentMethod } from "./data";

export type OrderStatus = "new" | "confirmed" | "shipping" | "done" | "cancelled";
export type PaymentStatus = "unpaid" | "pending" | "paid" | "failed" | "refunded";

export interface PublicOrder {
  code: string;
  createdAt: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  deliveryMethod: "delivery" | "pickup";
  firstName: string;
  gift: boolean;
  items: { name: string; nameEn: string | null; size: string | null; quantity: number; lineTotal: number }[];
  subtotal: number;
  shipping: number;
  total: number;
  simulated: boolean;
  /** only with the token */
  canPay?: boolean;
  next?: "none" | "transfer" | "gateway" | "simulate";
  methods?: PaymentMethod[];
  lastPayment?: "paid" | "failed" | "cancelled" | null;
}

const KEY = "recolte-orders-v1";
type Saved = { code: string; token: string; at: number };

function saved(): Saved[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(list) ? list.filter((o) => o?.code && o?.token) : [];
  } catch {
    return [];
  }
}

export function rememberOrder(code: string, token: string) {
  const list = [{ code, token, at: Date.now() }, ...saved().filter((o) => o.code !== code)].slice(0, 12);
  localStorage.setItem(KEY, JSON.stringify(list));
}

export const tokenFor = (code: string) => saved().find((o) => o.code === code)?.token ?? null;
export const rememberedOrders = () => saved();

/** The order, by token (this device) or by phone number; null when it is not found */
export async function fetchOrder(code: string, by: { token?: string | null; phone?: string }): Promise<PublicOrder | null> {
  const q = new URLSearchParams({ code });
  if (by.token) q.set("token", by.token);
  if (by.phone) q.set("phone", by.phone);
  const res = await fetch(`/api/recolte/order/lookup?${q}`, { cache: "no-store" });
  if (!res.ok) return null;
  return (await res.json()) as PublicOrder;
}

/** Change how to pay, or (practice mode) record the outcome of a payment */
export async function payOrder(
  code: string,
  token: string,
  body: { method?: PaymentMethod; result?: "paid" | "failed" | "cancelled" },
): Promise<PublicOrder | null> {
  const res = await fetch("/api/recolte/payment", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, token, ...body }),
  });
  const json = await res.json().catch(() => null);
  return (json?.order ?? (res.ok ? json : null)) as PublicOrder | null;
}

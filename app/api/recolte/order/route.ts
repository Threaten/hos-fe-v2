import { NextResponse } from "next/server";
import { API_URL } from "@/app/utils/constants";
import { SHOP_OPEN } from "@/app/recolte/_lib/launch";

/**
 * Places a Bonne Saison order in the CMS. Only the fields a buyer may set are passed on;
 * the CMS works out prices, delivery and the total itself (collections/Recolte/Orders.ts).
 */
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const METHODS = ["cod", "bank", "momo", "zalopay", "vnpay", "card"];

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
  }
  const en = body.lang === "en";
  const say = (vi: string, english: string) => (en ? english : vi);
  if (!SHOP_OPEN) return NextResponse.json({ error: say("Cửa hàng chưa mở đặt hàng.", "The shop is not taking orders yet.") }, { status: 403 });
  // A field people never see: filled in only by bots
  if (str(body.website, 100)) return NextResponse.json({ error: say("Không gửi được đơn.", "The order could not be sent.") }, { status: 400 });

  const items = (Array.isArray(body.items) ? body.items : [])
    .map((i) => ({ product: str((i as { id?: unknown })?.id, 40), quantity: Math.floor(Number((i as { qty?: unknown })?.qty)) }))
    .filter((i) => /^[a-f0-9]{24}$/i.test(i.product) && i.quantity > 0)
    .slice(0, 30);
  const order = {
    customerName: str(body.customerName, 120),
    phone: str(body.phone, 20),
    email: str(body.email, 120) || undefined,
    deliveryMethod: body.deliveryMethod === "pickup" ? "pickup" : "delivery",
    address: str(body.address, 300),
    city: str(body.city, 80),
    deliveryDate: str(body.deliveryDate, 60),
    paymentMethod: METHODS.includes(String(body.paymentMethod)) ? String(body.paymentMethod) : "cod",
    lang: en ? "en" : "vi",
    gift: Boolean(body.gift),
    giftMessage: str(body.giftMessage, 300),
    note: str(body.note, 500),
    items,
  };
  if (!order.customerName || !order.phone)
    return NextResponse.json({ error: say("Vui lòng cho biết tên và số điện thoại.", "Please give your name and phone number.") }, { status: 400 });
  if (!items.length) return NextResponse.json({ error: say("Giỏ hàng đang trống.", "Your basket is empty.") }, { status: 400 });
  const tryAgain = say("Chưa gửi được đơn, vui lòng thử lại hoặc gọi cho chúng tôi.", "Your order could not be sent. Please try again or call us.");

  try {
    const res = await fetch(`${API_URL}/api/recolte-orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(order),
      cache: "no-store",
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.doc) {
      const message = json?.errors?.[0]?.data?.errors?.[0]?.message || json?.errors?.[0]?.message;
      return NextResponse.json({ error: message && message !== "Something went wrong." ? message : tryAgain }, { status: 400 });
    }
    const d = json.doc;
    // the next step for the buyer: pay on the practice page (wallets, cards), transfer, or nothing
    const next = ["momo", "zalopay", "vnpay", "card"].includes(d.paymentMethod) ? "simulate" : d.paymentMethod === "bank" ? "transfer" : "none";
    return NextResponse.json({
      code: d.code,
      token: d.payToken,
      next,
      subtotal: d.subtotal,
      shipping: d.shipping,
      total: d.total,
      paymentMethod: d.paymentMethod,
      deliveryMethod: d.deliveryMethod,
      customerName: d.customerName,
      items: (d.items ?? []).map((i: { name?: string; quantity?: number; lineTotal?: number }) => ({ name: i.name, quantity: i.quantity, lineTotal: i.lineTotal })),
    });
  } catch {
    return NextResponse.json({ error: tryAgain }, { status: 502 });
  }
}

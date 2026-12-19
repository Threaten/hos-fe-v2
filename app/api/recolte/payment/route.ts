import { NextResponse } from "next/server";
import { API_URL } from "@/app/utils/constants";

/**
 * Change how an unpaid order is paid, or record the outcome chosen on the practice payment page.
 * Only the buyer's token allows it; the CMS checks everything again (recolte-orders/pay), and
 * accepts an outcome only while its "Simulated payments" is on.
 */
const METHODS = ["cod", "bank", "momo", "zalopay", "vnpay", "card"];
const RESULTS = ["paid", "failed", "cancelled"];

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "bad-request" }, { status: 400 });
  }
  const out: Record<string, string> = {
    code: String(body.code ?? "").trim().toUpperCase().slice(0, 12),
    token: String(body.token ?? "").slice(0, 64),
  };
  if (METHODS.includes(String(body.method))) out.method = String(body.method);
  if (RESULTS.includes(String(body.result))) out.result = String(body.result);
  if (!out.token || (!out.method && !out.result)) return NextResponse.json({ error: "bad-request" }, { status: 400 });
  try {
    const res = await fetch(`${API_URL}/api/recolte-orders/pay`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(out),
      cache: "no-store",
    });
    return NextResponse.json(await res.json(), { status: res.status, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "unavailable" }, { status: 502 });
  }
}

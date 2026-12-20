import { NextResponse } from "next/server";
import { API_URL } from "@/app/utils/constants";

/** An order as its buyer may see it: by the token from ordering, or by order number and phone (CMS: recolte-orders/lookup) */
export async function GET(request: Request) {
  const from = new URL(request.url).searchParams;
  const q = new URLSearchParams();
  const code = (from.get("code") ?? "").trim().toUpperCase().slice(0, 12);
  if (!/^(BS|RS)-[A-Z0-9]{6}$/.test(code)) return NextResponse.json({ error: "not-found" }, { status: 404 });
  q.set("code", code);
  const token = (from.get("token") ?? "").slice(0, 64);
  const phone = (from.get("phone") ?? "").replace(/[^\d+]/g, "").slice(0, 16);
  if (token) q.set("token", token);
  if (phone) q.set("phone", phone);
  if (!token && !phone) return NextResponse.json({ error: "not-found" }, { status: 404 });
  try {
    const res = await fetch(`${API_URL}/api/recolte-orders/lookup?${q}`, { cache: "no-store" });
    return NextResponse.json(await res.json(), { status: res.status, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "unavailable" }, { status: 502 });
  }
}

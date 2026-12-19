import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fetchProducts, fetchSite, paymentMethods, sandboxOn } from "../../_lib/data";
import { dict } from "../../_lib/dict";
import { isLang } from "../../_lib/i18n";
import { cartItem } from "../../_lib/product";
import Checkout from "./Checkout";

export const revalidate = 60;

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  return isLang(lang) ? { title: dict(lang).checkout.metaTitle, robots: { index: false } } : {};
}

export default async function CartPage({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const [products, site] = await Promise.all([fetchProducts(lang), fetchSite(lang)]);
  return (
    <Checkout
      products={products.map((p) => ({ ...cartItem(p), soldOut: p.stock === "out" }))}
      checkout={{
        shippingFee: site.shippingFee ?? 0,
        freeShippingFrom: site.freeShippingFrom ?? 0,
        shippingNote: site.shippingNote ?? null,
        pickupAddress: site.pickupAddress ?? null,
        methods: paymentMethods(site),
        sandbox: sandboxOn(site),
      }}
    />
  );
}

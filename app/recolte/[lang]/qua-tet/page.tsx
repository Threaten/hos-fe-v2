import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/app/components/JsonLd";
import { RECOLTE_URL, categoryOf, fetchProducts, fetchSite, isShopOpen } from "../../_lib/data";
import { vnd } from "../../_lib/format";
import { dict } from "../../_lib/dict";
import { href as hrefFor, isLang, type Lang } from "../../_lib/i18n";
import { alternatesFor, breadcrumbLd, defaultShareImage, describe } from "../../_lib/seo";
import ProductCard, { ProductGrid } from "../../_components/ProductCard";

export const revalidate = 60;

type Props = { params: Promise<{ lang: string }> };

/**
 * Tết gifts (/qua-tet, /en/tet-gifts): the page people land on from "quà Tết" searches.
 * Seasonal words live here rather than in the CMS; change the year and the dates once a year.
 * Tết Đinh Mùi falls on Saturday 6 February 2027.
 */
const TET = {
  vi: {
    metaTitle: "Quà Tết 2027: hộp quà mứt, xốt, siro handmade",
    metaDescription: "Hộp quà Tết Đinh Mùi 2027 từ bếp House of Senses: mứt ít đường, xốt và siro nấu theo mùa, hộp gỗ khắc tên, thiệp viết tay. Nhận đặt quà công ty, giao toàn quốc.",
    eyebrow: "Tết Đinh Mùi · 2027",
    title: ["Quà Tết,", "đóng hũ, đóng chai."],
    lead: "Những hũ nấu từ trái cây cuối năm: dâu Đà Lạt, tắc Cái Mơn, bưởi Năm Roi. Xếp sẵn trong hộp, kèm thiệp viết tay, để tặng gia đình, đối tác và đội ngũ.",
    toBoxes: "Xem hộp quà",
    toCompany: "Đặt quà công ty",
    boxesEyebrow: "Coffrets",
    boxesTitle: "Hộp quà",
    jarsEyebrow: "Mùa Tết",
    jarsTitle: "Hũ của mùa Tết",
    jarsText: "Mua lẻ để tự xếp giỏ quà, hoặc thêm một hũ vào hộp có sẵn.",
    companyEyebrow: "Quà doanh nghiệp",
    companyTitle: "Đặt quà cho công ty",
    companyText: "Từ 20 hộp, chúng tôi khắc tên công ty lên hộp và in thiệp riêng. Gửi cho chúng tôi số lượng, ngân sách mỗi hộp và ngày cần giao; bếp sẽ chọn hũ theo mùa và báo giá trong ngày.",
    companySteps: ["Báo số lượng, ngân sách và ngày giao", "Nhận báo giá và mẫu thiệp", "Bếp đóng hộp, giao tận văn phòng"],
    contactZalo: "Nhắn Zalo",
    contactCall: "Gọi cho chúng tôi",
    contactEmail: "Gửi email",
    contactFaq: "Xem cách liên hệ",
    deliveryEyebrow: "Giao kịp Tết",
    deliveryTitle: "Đặt sớm để quà đến trước Tết",
    delivery: [
      ["Nội thành TP.HCM", "1–2 ngày. Nhận đơn giao trước Tết đến hết 26 tháng Chạp (thứ Ba 2/2/2027)."],
      ["Các tỉnh khác", "3–5 ngày. Nên đặt trước 23 tháng Chạp (thứ Bảy 30/1/2027)."],
      ["Nhận tại bếp", "Miễn phí, tại Red Bistro, sau khi chúng tôi báo đơn đã sẵn sàng."],
    ] as [string, string][],
    free: (v: string) => `Miễn phí giao hàng nội thành TP.HCM cho đơn từ ${v}.`,
    breadcrumb: "Quà Tết",
    shop: "Kệ hàng",
  },
  en: {
    metaTitle: "Tết gifts 2027: handmade jam, sauce and syrup gift boxes",
    metaDescription: "Tết 2027 gift boxes from the House of Senses kitchen: low-sugar jams, seasonal sauces and syrups, engraved wooden boxes and handwritten cards. Company orders welcome, delivered across Vietnam.",
    eyebrow: "Lunar New Year · 2027",
    title: ["Tết gifts,", "jarred and bottled."],
    lead: "Jars cooked from the year's last fruit: Đà Lạt strawberries, Cái Mơn kumquats, Năm Roi pomelo. Packed in a box with a handwritten card, for family, partners and your team.",
    toBoxes: "See the gift boxes",
    toCompany: "Order for a company",
    boxesEyebrow: "Coffrets",
    boxesTitle: "Gift boxes",
    jarsEyebrow: "The Tết season",
    jarsTitle: "Jars for Tết",
    jarsText: "Buy them one by one to fill your own hamper, or add a jar to a ready box.",
    companyEyebrow: "Corporate gifts",
    companyTitle: "Gifts for your company",
    companyText: "From 20 boxes we engrave your company's name on the box and print your own card. Send us the number of boxes, a budget per box and the delivery date; the kitchen chooses jars by season and quotes the same day.",
    companySteps: ["Tell us how many, the budget and the date", "Get a quote and a card design", "We pack the boxes and deliver to your office"],
    contactZalo: "Message on Zalo",
    contactCall: "Call us",
    contactEmail: "Email us",
    contactFaq: "How to reach us",
    deliveryEyebrow: "In time for Tết",
    deliveryTitle: "Order early so it arrives before Tết",
    delivery: [
      ["Ho Chi Minh City", "1–2 days. Orders for delivery before Tết until Tuesday 2 February 2027."],
      ["Other provinces", "3–5 days. Best ordered by Saturday 30 January 2027."],
      ["Collect from the kitchen", "Free, at Red Bistro, once we tell you the order is ready."],
    ] as [string, string][],
    free: (v: string) => `Free delivery in Ho Chi Minh City on orders from ${v}.`,
    breadcrumb: "Tết gifts",
    shop: "Shop",
  },
} satisfies Record<Lang, unknown>;

/** Fruit of the last and first months of the year: what goes in a Tết jar */
const TET_MONTHS = ["12", "1", "2"];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const c = TET[lang];
  const description = describe(lang, await fetchSite(lang), c.metaDescription);
  return {
    title: { absolute: `${c.metaTitle} · Bonne Saison` },
    description,
    alternates: alternatesFor(lang, "/qua-tet"),
    openGraph: { title: c.metaTitle, description, images: [defaultShareImage(lang)] },
  };
}

export default async function TetGifts({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const c = TET[lang];
  const href = (p: string) => hrefFor(lang, p);
  const [site, products] = await Promise.all([fetchSite(lang), fetchProducts(lang)]);
  const shopOpen = isShopOpen(site);
  const available = products.filter((p) => p.stock !== "out");
  const boxes = available.filter((p) => categoryOf(p)?.slug === "hop-qua");
  const jars = available
    .filter((p) => !boxes.includes(p) && ((p.season ?? []).some((m) => TET_MONTHS.includes(m)) || (p.badges ?? []).includes("gift")))
    .slice(0, 8);
  const contacts = [
    site.zalo && { label: c.contactZalo, url: `https://zalo.me/${site.zalo.replace(/\D/g, "")}` },
    site.phone && { label: c.contactCall, url: `tel:${site.phone.replace(/\s/g, "")}` },
    site.email && { label: c.contactEmail, url: `mailto:${site.email}` },
  ].filter(Boolean) as { label: string; url: string }[];

  return (
    <>
      <JsonLd data={breadcrumbLd(lang, [[c.shop, "/san-pham"], [c.breadcrumb, "/qua-tet"]])} />
      {boxes.length > 0 && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: c.boxesTitle,
            itemListElement: boxes.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${RECOLTE_URL}${href(`/san-pham/${p.slug}`)}`, name: p.name })),
          }}
        />
      )}

      <section className="bg-[var(--rs-paper-2)]">
        <div className="rs-wrap py-16 text-center md:py-24">
          <p className="rs-eyebrow mb-6">{c.eyebrow}</p>
          <h1 className="rs-display rs-h1 mx-auto max-w-[16ch]">
            <span className="block">{c.title[0]}</span>
            <span className="block">{c.title[1]}</span>
          </h1>
          <p className="rs-lead mx-auto mt-7 max-w-[56ch]">{c.lead}</p>
          {!shopOpen && (
            <p className="mt-6">
              <strong className="font-semibold">{dict(lang).comingSoon.tag}.</strong> {dict(lang).comingSoon.text}
            </p>
          )}
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <a href="#hop-qua" className="rs-btn">{c.toBoxes}</a>
            <a href="#cong-ty" className="rs-btn rs-btn--ghost">{c.toCompany}</a>
          </div>
        </div>
      </section>

      {boxes.length > 0 && (
        <section id="hop-qua" className="rs-wrap scroll-mt-24 py-[var(--rs-section)]">
          <p className="rs-eyebrow mb-4">{c.boxesEyebrow}</p>
          <h2 className="rs-display rs-h2 mb-12">{c.boxesTitle}</h2>
          {/* Two or three boxes: larger tiles than the shelf's, so the row is not half empty */}
          <div className="grid max-w-4xl grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-8">
            {boxes.map((p, i) => (
              <ProductCard key={p.id} product={p} lang={lang} shopOpen={shopOpen} priority={i < 2} />
            ))}
          </div>
        </section>
      )}

      {jars.length > 0 && (
        <section className="border-t border-[var(--rs-line)] py-[var(--rs-section)]">
          <div className="rs-wrap">
            <div className="mb-12 grid gap-6 lg:grid-cols-2 lg:items-end">
              <div>
                <p className="rs-eyebrow mb-4">{c.jarsEyebrow}</p>
                <h2 className="rs-display rs-h2">{c.jarsTitle}</h2>
              </div>
              <p className="rs-lead">{c.jarsText}</p>
            </div>
            <ProductGrid products={jars} lang={lang} shopOpen={shopOpen} />
          </div>
        </section>
      )}

      <section id="cong-ty" className="rs-wrap scroll-mt-24 pb-[var(--rs-section)]">
        <div className="rs-label grid gap-10 p-8 sm:p-14 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-end">
          <div className="max-w-2xl">
            <p className="rs-eyebrow mb-5">{c.companyEyebrow}</p>
            <h2 className="rs-display rs-h2">{c.companyTitle}</h2>
            <p className="rs-lead mt-5">{c.companyText}</p>
          </div>
          <div>
            <ol className="space-y-3 text-[0.9375rem]">
              {c.companySteps.map((s, i) => (
                <li key={s} className="flex gap-4 border-b border-[var(--rs-line)] pb-3">
                  <span className="rs-display w-6 shrink-0">{i + 1}</span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              {contacts.length ? (
                contacts.map((k, i) => (
                  <a key={k.url} href={k.url} className={i === 0 ? "rs-btn" : "rs-link text-[0.9375rem]"}>
                    {k.label}
                  </a>
                ))
              ) : (
                <Link href={href("/hoi-dap")} className="rs-btn">{c.contactFaq}</Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Order-by dates are a promise the shop cannot make before it opens */}
      {shopOpen && (
      <section className="border-t border-[var(--rs-line)] bg-[var(--rs-cream)] py-[var(--rs-section)]">
        <div className="rs-wrap grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-16">
          <div>
            <p className="rs-eyebrow mb-4">{c.deliveryEyebrow}</p>
            <h2 className="rs-display rs-h2">{c.deliveryTitle}</h2>
          </div>
          <div>
            <dl className="border-t border-[var(--rs-line)]">
              {c.delivery.map(([k, v]) => (
                <div key={k} className="grid gap-1 border-b border-[var(--rs-line)] py-5 sm:grid-cols-[14rem_1fr] sm:gap-6">
                  <dt className="font-medium">{k}</dt>
                  <dd className="text-[var(--rs-ink-soft)]">{v}</dd>
                </div>
              ))}
            </dl>
            {site.freeShippingFrom ? <p className="mt-6 text-[var(--rs-ink-soft)]">{c.free(vnd(site.freeShippingFrom, lang))}</p> : null}
            <Link href={href("/chinh-sach/giao-hang")} className="rs-link mt-6 inline-block text-[0.9375rem]">
              {lang === "en" ? "Delivery policy" : "Chính sách giao hàng"}
            </Link>
          </div>
        </div>
      </section>
      )}
    </>
  );
}

import type { RecolteSite } from "./data";
import { paymentMethods } from "./data";
import { dict } from "./dict";
import { vnd } from "./format";
import type { Lang } from "./i18n";

/**
 * The four shop policies: delivery, returns, privacy and terms. Written once here in both
 * languages, with the figures (fees, free-delivery threshold, pickup, payment methods, contacts)
 * taken from Site & checkout in the CMS so a change there shows up here too.
 * These are working drafts: the shop should read them through before going live.
 */
export const POLICY_SLUGS = ["giao-hang", "doi-tra", "bao-mat", "dieu-khoan"] as const;
export type PolicySlug = (typeof POLICY_SLUGS)[number];
export const isPolicy = (s: string): s is PolicySlug => (POLICY_SLUGS as readonly string[]).includes(s);

export type Policy = { title: string; intro: string; sections: { heading: string; body: string[] }[] };

export const policyTitle = (slug: PolicySlug, lang: Lang) =>
  ({
    vi: { "giao-hang": "Giao hàng", "doi-tra": "Đổi trả & hoàn tiền", "bao-mat": "Bảo mật thông tin", "dieu-khoan": "Điều khoản mua hàng" },
    en: { "giao-hang": "Delivery", "doi-tra": "Returns & refunds", "bao-mat": "Privacy", "dieu-khoan": "Terms of sale" },
  })[lang][slug];

/** How to reach the shop, from whatever the CMS has */
function contactLine(site: RecolteSite, lang: Lang): string {
  const ways = [
    site.zalo && `Zalo ${site.zalo}`,
    site.phone && (lang === "en" ? `phone ${site.phone}` : `điện thoại ${site.phone}`),
    site.email && `email ${site.email}`,
  ].filter(Boolean);
  if (ways.length) return ways.join(lang === "en" ? ", " : ", ");
  return lang === "en" ? "the contact details on our FAQ page" : "thông tin liên hệ ở trang Hỏi đáp";
}

export function policy(slug: PolicySlug, site: RecolteSite, lang: Lang): Policy {
  const t = dict(lang);
  const fee = site.shippingFee ? vnd(site.shippingFee, lang) : null;
  const free = site.freeShippingFrom ? vnd(site.freeShippingFrom, lang) : null;
  const pay = paymentMethods(site).map((m) => t.method[m].title);
  const contact = contactLine(site, lang);
  const title = policyTitle(slug, lang);

  if (lang === "en") {
    switch (slug) {
      case "giao-hang":
        return {
          title,
          intro: "Every jar leaves the kitchen wrapped against knocks, after we have called or messaged you to confirm the order.",
          sections: [
            { heading: "Where and how long", body: [site.shippingNote || "Within Ho Chi Minh City in 1 to 2 days, other provinces in 3 to 5 days."] },
            {
              heading: "Cost",
              body: [
                fee ? `Delivery is ${fee} per order.` : "Delivery is free.",
                ...(free ? [`Orders from ${free} travel free.`] : []),
                "The exact fee is shown at checkout before you place the order.",
              ],
            },
            ...(site.pickupAddress ? [{ heading: "Collect from the kitchen", body: [`You can also collect your order at ${site.pickupAddress}, free of charge, once we confirm it is ready.`] }] : []),
            { heading: "On arrival", body: ["Please open the parcel in front of the courier. If a jar is cracked or leaking, take a photo and let us know (see Returns)."] },
          ],
        };
      case "doi-tra":
        return {
          title,
          intro: "Preserves are food, so we cannot take back an opened jar because of taste. Anything that arrives wrong is ours to put right.",
          sections: [
            { heading: "What we replace", body: ["A jar that arrives broken, cracked or leaking.", "A product that is not the one you ordered.", "A jar past its best-before date on arrival."] },
            { heading: "How", body: [`Within 48 hours of delivery, send a photo of the jar and your order code (RS-…) to ${contact}. We send a new jar at no cost, or refund you if that product is out of season.`] },
            { heading: "Refunds", body: ["Refunds go back by bank transfer, or to the wallet or card you paid with, within 7 working days of our confirmation."] },
            { heading: "What we cannot take back", body: ["Opened jars, unless the product itself was faulty.", "Jars kept in a way that differs from the storage advice on the label."] },
          ],
        };
      case "bao-mat":
        return {
          title,
          intro: "We ask only for what we need to get a jar to your door, and use it for nothing else.",
          sections: [
            { heading: "What we collect", body: ["Your name, phone number, delivery address, an email if you give one, and any note you add to the order."] },
            { heading: "What it is for", body: ["Confirming your order, delivering it, and contacting you about that order. We do not send newsletters unless you ask for them."] },
            { heading: "Who sees it", body: ["Our kitchen team, the courier who delivers your parcel, and the payment provider if you pay online. We never sell or rent your details."] },
            { heading: "On your device", body: ["Your basket and recent order codes are kept in your own browser so they are still there when you come back. Clearing your browser data removes them."] },
            { heading: "Your rights", body: [`To see, correct or delete what we hold about you, write to ${contact}.`] },
          ],
        };
      case "dieu-khoan":
        return {
          title,
          intro: "The short version of how buying from Récolte de Saison works.",
          sections: [
            { heading: "Orders", body: ["An order is confirmed once we have called or messaged you. Prices are in Vietnamese dong and are those shown when you place the order."] },
            { heading: "Seasonal stock", body: ["We cook in small batches while the fruit is in season. If a jar runs out after you order, we tell you and refund or swap it, as you prefer."] },
            { heading: "Payment", body: [pay.length ? `We accept: ${pay.join(", ")}.` : "Payment options are shown at checkout."] },
            { heading: "Keeping", body: ["Each label gives its storage advice and best-before date. Once open, keep the jar in the fridge and use a clean spoon."] },
            { heading: "Pictures", body: ["Colours on screen can differ slightly from the jar; fruit changes from batch to batch."] },
            { heading: "Questions", body: [`Write to ${contact}.`] },
          ],
        };
    }
  }

  switch (slug) {
    case "giao-hang":
      return {
        title,
        intro: "Mỗi hũ rời bếp đều được bọc chống sốc, sau khi chúng tôi đã gọi hoặc nhắn Zalo để xác nhận đơn với bạn.",
        sections: [
          { heading: "Giao đến đâu, bao lâu", body: [site.shippingNote || "Nội thành TP.HCM trong 1–2 ngày, các tỉnh khác 3–5 ngày."] },
          {
            heading: "Phí giao hàng",
            body: [fee ? `Phí giao hàng ${fee} mỗi đơn.` : "Giao hàng miễn phí.", ...(free ? [`Miễn phí giao hàng cho đơn từ ${free}.`] : []), "Phí chính xác hiện ở bước thanh toán trước khi bạn đặt."],
          },
          ...(site.pickupAddress ? [{ heading: "Nhận tại bếp", body: [`Bạn có thể nhận hàng miễn phí tại ${site.pickupAddress} khi chúng tôi báo đơn đã sẵn sàng.`] }] : []),
          { heading: "Khi nhận hàng", body: ["Bạn nên mở kiện trước mặt người giao. Nếu hũ nứt hoặc rò, hãy chụp ảnh và báo cho chúng tôi (xem mục Đổi trả)."] },
        ],
      };
    case "doi-tra":
      return {
        title,
        intro: "Mứt là thực phẩm nên chúng tôi không nhận lại hũ đã mở vì không hợp khẩu vị. Còn mọi thứ đến tay bạn không đúng, chúng tôi chịu trách nhiệm.",
        sections: [
          { heading: "Trường hợp được đổi", body: ["Hũ bị vỡ, nứt hoặc rò khi nhận.", "Giao sai sản phẩm so với đơn.", "Hũ đã quá hạn sử dụng khi đến tay bạn."] },
          { heading: "Cách đổi", body: [`Trong 48 giờ sau khi nhận hàng, gửi ảnh hũ và mã đơn (RS-…) qua ${contact}. Chúng tôi gửi hũ mới miễn phí, hoặc hoàn tiền nếu sản phẩm đã hết mùa.`] },
          { heading: "Hoàn tiền", body: ["Tiền được hoàn bằng chuyển khoản, hoặc về ví hay thẻ bạn đã dùng, trong 7 ngày làm việc kể từ khi chúng tôi xác nhận."] },
          { heading: "Không áp dụng", body: ["Hũ đã mở, trừ khi sản phẩm bị lỗi.", "Hũ bảo quản khác với hướng dẫn trên nhãn."] },
        ],
      };
    case "bao-mat":
      return {
        title,
        intro: "Chúng tôi chỉ hỏi những gì cần để đưa hũ đến tận cửa nhà bạn, và không dùng vào việc gì khác.",
        sections: [
          { heading: "Thông tin chúng tôi lưu", body: ["Họ tên, số điện thoại, địa chỉ giao hàng, email nếu bạn để lại, và ghi chú kèm đơn."] },
          { heading: "Dùng để làm gì", body: ["Xác nhận đơn, giao hàng và liên hệ với bạn về đơn đó. Chúng tôi không gửi tin quảng cáo nếu bạn không yêu cầu."] },
          { heading: "Ai được xem", body: ["Nhân viên bếp Récolte, đơn vị giao hàng mang kiện đến bạn, và cổng thanh toán nếu bạn trả trực tuyến. Chúng tôi không bán hay cho thuê thông tin của bạn."] },
          { heading: "Trên thiết bị của bạn", body: ["Giỏ hàng và mã các đơn gần đây được lưu ngay trong trình duyệt của bạn để lần sau vẫn còn. Xoá dữ liệu trình duyệt sẽ xoá chúng."] },
          { heading: "Quyền của bạn", body: [`Để xem, sửa hoặc xoá thông tin chúng tôi đang lưu, hãy liên hệ qua ${contact}.`] },
        ],
      };
    case "dieu-khoan":
      return {
        title,
        intro: "Tóm tắt cách mua hàng tại Récolte de Saison.",
        sections: [
          { heading: "Đặt hàng", body: ["Đơn được xác nhận sau khi chúng tôi gọi hoặc nhắn tin cho bạn. Giá tính bằng đồng Việt Nam, theo giá hiển thị lúc bạn đặt."] },
          { heading: "Hàng theo mùa", body: ["Chúng tôi nấu từng mẻ nhỏ khi trái cây vào mùa. Nếu một hũ hết sau khi bạn đặt, chúng tôi sẽ báo và hoàn tiền hoặc đổi hũ khác, tuỳ bạn chọn."] },
          { heading: "Thanh toán", body: [pay.length ? `Chúng tôi nhận: ${pay.join(", ")}.` : "Các cách thanh toán hiện ở bước đặt hàng."] },
          { heading: "Bảo quản", body: ["Mỗi nhãn ghi cách bảo quản và hạn dùng. Sau khi mở, giữ hũ trong tủ lạnh và dùng thìa sạch."] },
          { heading: "Hình ảnh", body: ["Màu trên màn hình có thể khác hũ thật một chút; trái cây mỗi mẻ cũng mỗi khác."] },
          { heading: "Thắc mắc", body: [`Liên hệ qua ${contact}.`] },
        ],
      };
  }
}

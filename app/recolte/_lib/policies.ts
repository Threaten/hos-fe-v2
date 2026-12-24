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
  return lang === "en" ? "the contact details on our FAQ page" : "thông tin liên hệ ở trang Hỗ trợ";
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
          intro: "We'll call or message you to confirm your order before we send it. All glass jars and bottles are packed in protective wrapping.",
          sections: [
            { heading: "Delivery times", body: [site.shippingNote || "Within Ho Chi Minh City in 1 to 2 days, other provinces in 3 to 5 days."] },
            {
              heading: "Delivery fee",
              body: [
                fee ? `Delivery is ${fee} per order.` : "Delivery is free.",
                ...(free ? [`Delivery is free on orders over ${free}.`] : []),
                "You will see the exact fee at checkout before you place your order.",
              ],
            },
            ...(site.pickupAddress ? [{ heading: "Store pickup", body: [`You can pick up your order for free at ${site.pickupAddress} once we let you know it is ready.`] }] : []),
            { heading: "When your order arrives", body: ["Please check your order while the courier is there. If anything is cracked or leaking, take a photo and contact us (see Returns & refunds)."] },
          ],
        };
      case "doi-tra":
        return {
          title,
          intro: "If your order arrives damaged or incorrect, we will replace it or refund you. As these are food products, we can't accept returns of opened items because of taste.",
          sections: [
            { heading: "What we replace", body: ["Products that arrive broken, cracked or leaking.", "Products that don't match your order.", "Products past their best-before date on arrival."] },
            { heading: "How to request a replacement", body: [`Within 48 hours of delivery, contact us via ${contact} with a photo of the product and your order number (BS-…). We will send a free replacement, or a refund if the product is sold out.`] },
            { heading: "Refunds", body: ["We refund you by bank transfer, or to the wallet or card you paid with, within 7 working days of confirming your request."] },
            { heading: "What we can't accept", body: ["Opened products, unless they are faulty.", "Products not stored as shown on the label."] },
          ],
        };
      case "bao-mat":
        return {
          title,
          intro: "We only collect the information we need to process and deliver your order.",
          sections: [
            { heading: "What we collect", body: ["Your name, phone number, delivery address, email (if provided) and order notes."] },
            { heading: "How we use it", body: ["To confirm and deliver your order, and to contact you about it. We don't send marketing messages unless you ask for them."] },
            { heading: "Who can see it", body: ["Bonne Saison staff, the courier, and the payment provider if you pay online. We never sell or rent your information."] },
            { heading: "On your device", body: ["Your cart and recent order numbers are saved in your browser. Clearing your browser data will remove them."] },
            { heading: "Your rights", body: [`To view, correct or delete your information, contact us via ${contact}.`] },
          ],
        };
      case "dieu-khoan":
        return {
          title,
          intro: "These terms apply when you order from Bonne Saison.",
          sections: [
            { heading: "Orders", body: ["Your order is confirmed once we have called or messaged you. Prices are in Vietnamese dong, as shown when you order."] },
            { heading: "Seasonal products", body: ["We make small batches while ingredients are in season. If a product sells out after you order, we will contact you to offer a refund or another product."] },
            { heading: "Payment", body: [pay.length ? `We accept: ${pay.join(", ")}.` : "Payment options are shown at checkout."] },
            { heading: "Storage", body: ["Storage instructions and the best-before date are on the label. Once opened, keep refrigerated and use a clean spoon."] },
            { heading: "Product images", body: ["Actual products may look slightly different, as colour varies from batch to batch."] },
            { heading: "Contact", body: [`Contact us via ${contact}.`] },
          ],
        };
    }
  }

  switch (slug) {
    case "giao-hang":
      return {
        title,
        intro: "Chúng tôi gọi hoặc nhắn Zalo để xác nhận đơn trước khi giao. Hũ và chai thủy tinh được bọc chống sốc.",
        sections: [
          { heading: "Thời gian giao hàng", body: [site.shippingNote || "Nội thành TP.HCM trong 1–2 ngày, các tỉnh khác 3–5 ngày."] },
          {
            heading: "Phí giao hàng",
            body: [fee ? `Phí giao hàng ${fee} mỗi đơn.` : "Giao hàng miễn phí.", ...(free ? [`Miễn phí giao hàng cho đơn từ ${free}.`] : []), "Phí giao hàng được hiển thị trước khi bạn xác nhận đặt hàng."],
          },
          ...(site.pickupAddress ? [{ heading: "Nhận tại cửa hàng", body: [`Bạn có thể nhận hàng miễn phí tại ${site.pickupAddress} khi chúng tôi báo đơn đã sẵn sàng.`] }] : []),
          { heading: "Khi nhận hàng", body: ["Bạn nên kiểm tra hàng khi người giao còn ở đó. Nếu sản phẩm bị nứt, vỡ hoặc rò rỉ, vui lòng chụp ảnh và liên hệ với chúng tôi (xem mục Đổi trả & hoàn tiền)."] },
        ],
      };
    case "doi-tra":
      return {
        title,
        intro: "Chúng tôi đổi hàng hoặc hoàn tiền nếu sản phẩm bị hư hỏng hoặc giao sai. Vì là thực phẩm, chúng tôi không nhận lại sản phẩm đã mở vì lý do khẩu vị.",
        sections: [
          { heading: "Trường hợp được đổi", body: ["Sản phẩm bị vỡ, nứt hoặc rò rỉ khi nhận.", "Sản phẩm giao không đúng đơn hàng.", "Sản phẩm đã quá hạn sử dụng khi nhận."] },
          { heading: "Cách đổi", body: [`Trong vòng 48 giờ sau khi nhận hàng, bạn gửi ảnh sản phẩm và mã đơn hàng (BS-…) cho chúng tôi qua ${contact}. Chúng tôi sẽ gửi sản phẩm mới miễn phí, hoặc hoàn tiền nếu đã hết hàng.`] },
          { heading: "Hoàn tiền", body: ["Chúng tôi hoàn tiền qua chuyển khoản, hoặc về ví hay thẻ bạn đã thanh toán, trong 7 ngày làm việc kể từ khi xác nhận."] },
          { heading: "Không áp dụng", body: ["Sản phẩm đã mở, trừ khi bị lỗi.", "Sản phẩm không được bảo quản theo hướng dẫn trên nhãn."] },
        ],
      };
    case "bao-mat":
      return {
        title,
        intro: "Chúng tôi chỉ thu thập thông tin cần thiết để xử lý và giao đơn hàng.",
        sections: [
          { heading: "Thông tin thu thập", body: ["Họ tên, số điện thoại, địa chỉ giao hàng, email (nếu có) và ghi chú đơn hàng."] },
          { heading: "Mục đích sử dụng", body: ["Xác nhận đơn, giao hàng và liên hệ về đơn hàng của bạn. Chúng tôi không gửi tin quảng cáo nếu bạn không yêu cầu."] },
          { heading: "Ai được xem thông tin", body: ["Nhân viên Bonne Saison, đơn vị giao hàng và cổng thanh toán nếu bạn thanh toán online. Chúng tôi không bán hay cho thuê thông tin của bạn."] },
          { heading: "Thông tin lưu trên thiết bị", body: ["Giỏ hàng và mã đơn hàng gần đây được lưu trong trình duyệt của bạn, và sẽ mất khi bạn xóa dữ liệu trình duyệt."] },
          { heading: "Quyền của bạn", body: [`Để xem, sửa hoặc xóa thông tin của mình, bạn liên hệ với chúng tôi qua ${contact}.`] },
        ],
      };
    case "dieu-khoan":
      return {
        title,
        intro: "Điều khoản áp dụng khi bạn đặt hàng tại Bonne Saison.",
        sections: [
          { heading: "Đặt hàng", body: ["Đơn hàng được xác nhận sau khi chúng tôi gọi hoặc nhắn tin cho bạn. Giá tính bằng đồng Việt Nam, theo giá hiển thị lúc đặt hàng."] },
          { heading: "Sản phẩm theo mùa", body: ["Chúng tôi nấu số lượng ít khi nguyên liệu vào mùa. Nếu sản phẩm hết hàng sau khi bạn đặt, chúng tôi sẽ liên hệ để hoàn tiền hoặc đổi sang sản phẩm khác."] },
          { heading: "Thanh toán", body: [pay.length ? `Chúng tôi chấp nhận: ${pay.join(", ")}.` : "Các phương thức thanh toán được hiển thị khi đặt hàng."] },
          { heading: "Bảo quản", body: ["Cách bảo quản và hạn sử dụng được ghi trên nhãn. Sau khi mở, bảo quản trong tủ lạnh và dùng muỗng sạch."] },
          { heading: "Hình ảnh", body: ["Sản phẩm thực tế có thể khác đôi chút so với hình, vì màu sắc thay đổi theo từng mẻ."] },
          { heading: "Liên hệ", body: [`Bạn liên hệ với chúng tôi qua ${contact}.`] },
        ],
      };
  }
}

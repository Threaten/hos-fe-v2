import Link from "next/link";
import { notFound } from "next/navigation";
import { API_URL } from "@/app/utils/constants";
import { resolveBackendMediaUrl } from "@/app/utils/media";
import { mapsUrl } from "@/app/utils/maps";
import { displayName } from "@/app/utils/tenantServer";
import PrintButton from "./PrintButton";
import { translate } from "@/app/i18n/translate";

/** What GET /api/reservations/letter/<booking no.> returns (be: collections/Reservations/letter.ts) */
export interface Letter {
  code: string;
  name: string | null;
  /** Masked: "090 ••• 4567" */
  phone: string | null;
  reservationDateTime: string;
  numberOfGuests: number;
  specialRequests: string | null;
  branch: {
    name: string;
    domain: string;
    address: string | null;
    phone: string | null;
    mainColor: string | null;
    logo: string | null;
  } | null;
}

export async function fetchLetter(code: string): Promise<Letter | null> {
  if (!/^[A-Za-z]{1,3}-[A-Za-z0-9]{4}-[A-Za-z0-9]{4}$/.test(code)) return null;
  try {
    const res = await fetch(`${API_URL}/api/reservations/letter/${encodeURIComponent(code)}`, { cache: "no-store" });
    return res.ok ? ((await res.json()) as Letter) : null;
  } catch {
    return null;
  }
}

const ZONE = "Asia/Ho_Chi_Minh";
const dateIn = (iso: string, locale: string) =>
  new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: ZONE }).format(new Date(iso));
const timeOf = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: ZONE }).format(new Date(iso));
/** "thứ sáu, 12 tháng 12, 2026" → "Thứ Sáu, 12 tháng 12, 2026" */
const capitaliseDay = (s: string) => s.replace(/^(thứ|chủ) (\S+)/i, (_, a: string, b: string) => `${a[0].toUpperCase()}${a.slice(1)} ${b[0].toUpperCase()}${b.slice(1)}`);

/**
 * The confirmation letter a guest sees right after booking on the website:
 * the branch's logo in the middle, then the letter in English, then in Vietnamese.
 * A booking sent through the website is a booking made: the restaurant only calls if something changes.
 */
export default async function ReservationLetter({ code }: { code: string }) {
  const letter = await fetchLetter(code);
  if (!letter?.branch) notFound();
  const { branch } = letter;
  const name = displayName(branch.name);
  const logo = branch.logo ? resolveBackendMediaUrl({ url: branch.logo }) : "";
  const when = letter.reservationDateTime;
  const tel = branch.phone ? `tel:${branch.phone.replace(/\s+/g, "")}` : null;
  const map = branch.address ? mapsUrl({ name, address: branch.address }) : null;
  const guestName = letter.name?.trim();

  const Details = ({ vi }: { vi?: boolean }) => (
    <dl
      lang={vi ? "vi" : undefined}
      className="mt-7 grid grid-cols-[minmax(0,8.5rem)_minmax(0,1fr)] sm:grid-cols-[minmax(0,9.5rem)_minmax(0,1fr)] gap-x-5 gap-y-2.5"
    >
      <dt className="hs-letter-dt">{vi ? "Mã đặt bàn" : "Booking no."}</dt>
      <dd className="font-semibold tracking-[0.08em]">{letter.code}</dd>
      {guestName && (
        <>
          <dt className="hs-letter-dt">{vi ? "Họ tên" : "Name"}</dt>
          <dd>{guestName}</dd>
        </>
      )}
      <dt className="hs-letter-dt">{vi ? "Ngày" : "Date"}</dt>
      <dd>{vi ? capitaliseDay(dateIn(when, "vi-VN")) : dateIn(when, "en-GB")}</dd>
      <dt className="hs-letter-dt">{vi ? "Giờ" : "Time"}</dt>
      <dd>{timeOf(when)}</dd>
      <dt className="hs-letter-dt">{vi ? "Số khách" : "Guests"}</dt>
      <dd>
        {letter.numberOfGuests} {vi ? "người" : letter.numberOfGuests === 1 ? "person" : "people"}
      </dd>
      {letter.specialRequests?.trim() && (
        <>
          <dt className="hs-letter-dt">{vi ? "Ghi chú" : "Your note"}</dt>
          <dd className="whitespace-pre-line [overflow-wrap:anywhere]">{letter.specialRequests.trim()}</dd>
        </>
      )}
      {branch.address && (
        <>
          <dt className="hs-letter-dt">{vi ? "Địa chỉ" : "Where"}</dt>
          <dd>
            {vi ? translate(branch.address, "vi") : branch.address}
            {map && (
              <>
                <br />
                <a href={map} target="_blank" rel="noopener noreferrer" className="hs-letter-a">
                  {vi ? "Mở trên Google Maps" : "Open in Google Maps"}
                </a>
              </>
            )}
          </dd>
        </>
      )}
    </dl>
  );

  const Phone = () =>
    tel ? (
      <a href={tel} className="hs-letter-a whitespace-nowrap">
        {branch.phone}
      </a>
    ) : null;

  return (
    <div className="hos-gutter pt-10 md:pt-16">
      <style>{`
        .hs-letter-dt { color: var(--ink-faint); font-size: 0.875rem; letter-spacing: .08em; text-transform: uppercase; padding-top: 2px; }
        .hs-letter-a { color: var(--letter-pen); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 3px; }
        .hs-letter-a:hover { opacity: .7; }
        @media print {
          body * { visibility: hidden; }
          .hs-letter, .hs-letter * { visibility: visible; }
          .hs-letter { position: absolute; inset: 0 0 auto 0; margin: 0 auto !important; box-shadow: none !important; }
          .hs-letter-actions { display: none !important; }
        }
      `}</style>
      <article
        className="hs-letter mx-auto max-w-[640px] px-6 sm:px-12 md:px-16 pt-12 md:pt-14 pb-10 md:pb-12 text-[1.0625rem] leading-[1.55]"
        style={{
          ["--letter-pen" as string]: branch.mainColor || "var(--pen)",
          background: "var(--paper)",
          color: "var(--ink)",
          boxShadow: "0 1px 0 var(--line), 0 24px 60px -32px color-mix(in oklab, var(--ink) 35%, transparent)",
        }}
      >
        {logo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} alt={name} width={112} height={112} className="block mx-auto w-28 h-28 object-contain" />
        )}
        <p className="mt-3.5 text-center text-[0.9375rem] tracking-[0.12em] uppercase" style={{ color: "var(--letter-pen)" }}>
          {name} &middot; House of Senses
        </p>
        <p
          className="table mx-auto mt-7 px-3 py-1 text-center text-[0.8125rem] tracking-[0.12em] uppercase border"
          style={{ color: "var(--letter-pen)", borderColor: "currentColor", background: "color-mix(in oklab, var(--letter-pen) 8%, var(--paper))" }}
        >
          {/* One line where it fits; on a phone, each language on its own line */}
          <span className="block sm:inline">Booking confirmed</span>
          <span className="hidden sm:inline"> &middot; </span>
          <span lang="vi" className="block sm:inline">Đã xác nhận đặt bàn</span>
        </p>

        {/* English first */}
        <h1 className="mt-5 text-center font-medium text-[clamp(1.75rem,5vw,2.25rem)] leading-[1.1] tracking-[-0.02em]">
          {guestName ? <>Thank you, {guestName}.<br /></> : null}
          Your booking is confirmed.
        </h1>
        <p className="mt-3.5 mx-auto max-w-[46ch] text-center" style={{ color: "var(--ink-soft)" }}>
          <span className="block">We look forward to seeing you.</span>
          <span className="block">If anything changes on our side,</span>
          <span className="block">
            we&apos;ll call you on the number you gave us
            {letter.phone ? <>, <span className="whitespace-nowrap">{letter.phone}</span></> : null}.
          </span>
        </p>
        <Details />
        <p className="mt-5">
          <span className="block">We hold your table for 15 minutes after your booking time.</span>
          {tel ? (
            <>
              <span className="block">Running later than that, or need to change your plans?</span>
              <span className="block">Please call us on <Phone />.</span>
            </>
          ) : null}
        </p>
        <p className="mt-6">
          Warmly,
          <span className="block" style={{ color: "var(--letter-pen)" }}>The {name} team</span>
        </p>

        {/* Vietnamese after */}
        <p
          className="mt-10 flex items-center gap-3.5 text-[0.8125rem] tracking-[0.14em] uppercase before:content-[''] before:flex-1 before:h-px after:content-[''] after:flex-1 after:h-px before:bg-[var(--line)] after:bg-[var(--line)]"
          style={{ color: "var(--ink-faint)" }}
        >
          Tiếng Việt
        </p>
        <div lang="vi">
          <h1 className="mt-5 text-center font-medium text-[clamp(1.75rem,5vw,2.25rem)] leading-[1.1] tracking-[-0.02em]">
            {guestName ? <>Cảm ơn {guestName}.<br /></> : null}
            Đặt bàn của bạn đã được xác nhận.
          </h1>
          <p className="mt-3.5 mx-auto max-w-[46ch] text-center" style={{ color: "var(--ink-soft)" }}>
            <span className="block">Hẹn gặp bạn tại nhà hàng.</span>
            <span className="block">Nếu có thay đổi,</span>
            <span className="block">
              nhà hàng sẽ gọi cho bạn qua số điện thoại bạn đã cung cấp
              {letter.phone ? <>, <span className="whitespace-nowrap">{letter.phone}</span></> : null}.
            </span>
          </p>
          <Details vi />
          <p className="mt-5">
            <span className="block">Nhà hàng giữ bàn tối đa 15 phút sau giờ đặt.</span>
            {tel ? <span className="block">Nếu bạn đến trễ hơn hoặc cần đổi lịch, vui lòng gọi <Phone />.</span> : null}
          </p>
          <p className="mt-6">
            Thân mến,
            <span className="block" style={{ color: "var(--letter-pen)" }}>Đội ngũ {name}</span>
          </p>
        </div>

        <div className="hs-letter-actions mt-10 flex flex-wrap justify-center gap-2.5">
          <PrintButton />
          <Link
            href="/"
            className="text-[0.875rem] tracking-[0.08em] uppercase px-[18px] py-2.5 border"
            style={{ color: "var(--letter-pen)", borderColor: "var(--letter-pen)" }}
          >
            Back to {name}
          </Link>
        </div>

        <p className="mt-9 pt-[18px] border-t text-center text-[0.875rem] [overflow-wrap:anywhere]" style={{ borderColor: "var(--line)", color: "var(--ink-faint)" }}>
          {branch.domain}.houseofsenses.vn/reservation/{letter.code}
        </p>
      </article>
    </div>
  );
}

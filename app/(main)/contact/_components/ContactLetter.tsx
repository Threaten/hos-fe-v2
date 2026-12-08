"use client";
import Link from "next/link";
import type { Tenant } from "@/api/queries";
import { resolveBackendMediaUrl } from "@/app/utils/media";
import { useLang } from "@/app/i18n/useT";

/** "red bistro" → "Red Bistro" */
const titleCase = (s: string) =>
  s
    .trim()
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

/**
 * The note a guest sees right after sending the contact form: the same letter as after a
 * booking (the branch's logo, the page's language first, then the other), saying the message has
 * arrived and the restaurant will get back to them soon.
 */
export default function ContactLetter({
  branch,
  guestName,
  onAnother,
}: {
  branch: Tenant | null;
  guestName?: string;
  /** Back to an empty form, for a second note */
  onAnother: () => void;
}) {
  const name = branch ? titleCase(branch.name) : "House of Senses";
  // The CMS may give the logo as an address on its own server ("http://localhost:3920/api/media/…"): keep the path only
  const logoPath = branch?.logo?.url?.replace(/^https?:\/\/[^/]+/, "");
  const logo = logoPath ? resolveBackendMediaUrl({ url: logoPath }) : "";
  const tel = branch?.phone ? `tel:${branch.phone.replace(/\s+/g, "")}` : null;
  const guest = guestName?.trim();
  const viFirst = useLang() === "vi";
  // The headline in the page's language is the page heading
  const EnH = viFirst ? "h2" : "h1";
  const ViH = viFirst ? "h1" : "h2";

  const Phone = () =>
    tel ? (
      <a href={tel} className="hs-letter-a whitespace-nowrap">
        {branch?.phone}
      </a>
    ) : null;

  const enPart = (
    <div lang="en">
      <EnH className="mt-5 text-center font-medium text-[clamp(1.75rem,5vw,2.25rem)] leading-[1.1] tracking-[-0.02em]">
        {guest ? (
          <>
            Thank you, {guest}.<br />
          </>
        ) : null}
        We have your message.
      </EnH>
      <p
        className="mt-3.5 mx-auto max-w-[46ch] text-center"
        style={{ color: "var(--ink-soft)" }}
      >
        We&apos;ll be in touch as soon as we can to talk it through, on the
        phone number you gave us.
      </p>
      {tel ? (
        <p className="mt-5 text-center">
          Something that can&apos;t wait? Call us on <Phone />.
        </p>
      ) : null}
      <p className="mt-6">
        Warmly,
        <span className="block" style={{ color: "var(--letter-pen)" }}>
          The {name} team
        </span>
      </p>
    </div>
  );

  const viPart = (
    <div lang="vi">
      <ViH className="mt-5 text-center font-medium text-[clamp(1.75rem,5vw,2.25rem)] leading-[1.1] tracking-[-0.02em]">
        {guest ? (
          <>
            Cảm ơn {guest}.<br />
          </>
        ) : null}
        Chúng tôi đã nhận được tin nhắn của bạn.
      </ViH>
      <p
        className="mt-3.5 mx-auto max-w-[46ch] text-center"
        style={{ color: "var(--ink-soft)" }}
      >
        Nhà hàng sẽ liên hệ với bạn trong thời gian sớm nhất để trao đổi thêm,
        qua số điện thoại bạn đã để lại.
      </p>
      {tel ? (
        <p className="mt-5 text-center">
          Nếu cần gấp, bạn vui lòng gọi <Phone />.
        </p>
      ) : null}
      <p className="mt-6">
        Thân mến,
        <span className="block" style={{ color: "var(--letter-pen)" }}>
          Đội ngũ {name}
        </span>
      </p>
    </div>
  );

  return (
    <div className="hos-gutter pt-10 md:pt-16">
      <style>{`
        .hs-letter-a { color: var(--letter-pen); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 3px; }
        .hs-letter-a:hover { opacity: .7; }
      `}</style>
      <article
        role="status"
        className="hs-letter mx-auto max-w-[640px] px-6 sm:px-12 md:px-16 pt-12 md:pt-14 pb-10 md:pb-12 text-[1.0625rem] leading-[1.55] animate-rise"
        style={{
          ["--letter-pen" as string]: branch?.mainColor || "var(--pen)",
          background: "var(--paper)",
          color: "var(--ink)",
          boxShadow:
            "0 1px 0 var(--line), 0 24px 60px -32px color-mix(in oklab, var(--ink) 35%, transparent)",
        }}
      >
        {logo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logo}
            alt={name}
            width={112}
            height={112}
            className="block mx-auto w-28 h-28 object-contain"
          />
        )}
        <p
          className="mt-3.5 text-center text-[0.9375rem] tracking-[0.12em] uppercase"
          style={{ color: "var(--letter-pen)" }}
        >
          {branch ? <>{name} &middot; House of Senses</> : "House of Senses"}
        </p>
        <p
          className="table mx-auto mt-7 px-3 py-1 text-center text-[0.8125rem] tracking-[0.12em] uppercase border"
          style={{
            color: "var(--letter-pen)",
            borderColor: "currentColor",
            background:
              "color-mix(in oklab, var(--letter-pen) 8%, var(--paper))",
          }}
        >
          {/* One line where it fits; on a phone, each language on its own line */}
          <span lang={viFirst ? "vi" : "en"} className="block sm:inline">
            {viFirst ? "Đã nhận tin nhắn" : "Message received"}
          </span>
          <span className="hidden sm:inline"> &middot; </span>
          <span lang={viFirst ? "en" : "vi"} className="block sm:inline">
            {viFirst ? "Message received" : "Đã nhận tin nhắn"}
          </span>
        </p>

        {/* The page's language first, the other after */}
        {viFirst ? viPart : enPart}
        <p
          className="mt-10 flex items-center gap-3.5 text-[0.8125rem] tracking-[0.14em] uppercase before:content-[''] before:flex-1 before:h-px after:content-[''] after:flex-1 after:h-px before:bg-[var(--line)] after:bg-[var(--line)]"
          style={{ color: "var(--ink-faint)" }}
        >
          {viFirst ? "English" : "Tiếng Việt"}
        </p>
        {viFirst ? enPart : viPart}

        <div className="mt-10 flex flex-wrap justify-center gap-2.5">
          <button
            type="button"
            onClick={onAnother}
            className="text-[0.875rem] tracking-[0.08em] uppercase px-[18px] py-2.5 border cursor-pointer"
            style={{
              background: "var(--letter-pen)",
              borderColor: "var(--letter-pen)",
              color: "var(--paper)",
            }}
          >
            Send another note / <span lang="vi">Gửi tin nhắn khác</span>
          </button>
          <Link
            href={viFirst ? "/vi" : "/"}
            className="text-[0.875rem] tracking-[0.08em] uppercase px-[18px] py-2.5 border"
            style={{
              color: "var(--letter-pen)",
              borderColor: "var(--letter-pen)",
            }}
          >
            {viFirst ? <>Về trang {name}</> : <>Back to {name}</>}
          </Link>
        </div>
      </article>
    </div>
  );
}

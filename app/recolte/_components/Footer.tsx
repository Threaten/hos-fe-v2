import Link from "next/link";
import { paymentMethods, type RecolteSite } from "../_lib/data";
import { POLICY_SLUGS, policyTitle } from "../_lib/policies";
import { PaymentBadge } from "./MethodMark";
import { dict } from "../_lib/dict";
import { href as hrefFor, shelfHref, type Lang } from "../_lib/i18n";

export default function Footer({ site, lang }: { site: RecolteSite; lang: Lang }) {
  const t = dict(lang);
  const href = (p: string) => hrefFor(lang, p);
  const contacts = [
    site.phone && { label: t.footer.phone, value: site.phone, href: `tel:${site.phone.replace(/\s/g, "")}` },
    site.zalo && { label: "Zalo", value: site.zalo, href: `https://zalo.me/${site.zalo.replace(/\D/g, "")}` },
    site.email && { label: "Email", value: site.email, href: `mailto:${site.email}` },
  ].filter(Boolean) as { label: string; value: string; href: string }[];
  const socials = [
    site.instagram && { label: "Instagram", href: site.instagram },
    site.facebook && { label: "Facebook", href: site.facebook },
  ].filter(Boolean) as { label: string; href: string }[];
  const hasContact = contacts.length + socials.length > 0;
  const methods = paymentMethods(site);

  return (
    <footer className="rs-solid mt-auto">
      {/* The label, writ large: the same three lines as on every jar */}
      <div className="rs-wrap border-b border-[var(--rs-line)] py-16 text-center md:py-24">
        <p className="rs-eyebrow">{t.label.kicker}</p>
        <p className="rs-display mt-4 text-[clamp(2.75rem,9vw,7.5rem)] leading-[0.95]">Récolte de Saison</p>
        <p className="rs-eyebrow mt-5">{t.label.range}</p>
      </div>
      <div className={`rs-wrap grid grid-cols-2 gap-x-6 gap-y-12 py-16 md:py-20 ${hasContact ? "sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1fr]" : "sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]"}`}>
        <div className="col-span-2 lg:col-span-1">
          <p className="max-w-sm text-[0.9375rem] text-[var(--rs-ink-soft)]">
            {t.footer.about}
          </p>
          {site.pickupAddress && (
            <p className="mt-6 max-w-sm text-[0.9375rem]">
              <span className="rs-eyebrow mb-1.5 block">{t.footer.address}</span>
              <a
                className="rs-link--quiet"
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.pickupAddress)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                {site.pickupAddress}
              </a>
            </p>
          )}
        </div>
        <div>
          <p className="rs-eyebrow mb-4">{t.footer.shop}</p>
          <ul className="space-y-2.5 text-[0.9375rem]">
            <li><Link className="rs-link--quiet" href={href("/san-pham")}>{t.footer.allProducts}</Link></li>
            <li><Link className="rs-link--quiet" href={shelfHref(lang, "hop-qua")}>{t.footer.giftBoxes}</Link></li>
            <li><Link className="rs-link--quiet" href={href("/gio-hang")}>{t.cart.title}</Link></li>
            <li><Link className="rs-link--quiet" href={href("/tra-cuu")}>{t.nav.track}</Link></li>
          </ul>
        </div>
        <div>
          <p className="rs-eyebrow mb-4">Récolte</p>
          <ul className="space-y-2.5 text-[0.9375rem]">
            <li><Link className="rs-link--quiet" href={href("/cau-chuyen")}>{t.nav.story}</Link></li>
            <li><Link className="rs-link--quiet" href={href("/cau-chuyen#mua-vu")}>{t.nav.calendar}</Link></li>
            <li><Link className="rs-link--quiet" href={href("/hoi-dap")}>{t.nav.faq}</Link></li>
            <li><a className="rs-link--quiet" href={lang === "en" ? "https://houseofsenses.vn" : "https://houseofsenses.vn/vi"}>House of Senses</a></li>
          </ul>
        </div>
        <div>
          <p className="rs-eyebrow mb-4">{t.footer.policies}</p>
          <ul className="space-y-2.5 text-[0.9375rem]">
            {POLICY_SLUGS.map((s) => (
              <li key={s}><Link className="rs-link--quiet" href={href(`/chinh-sach/${s}`)}>{policyTitle(s, lang)}</Link></li>
            ))}
          </ul>
        </div>
        {/* Left out until the CMS has a phone, Zalo, email or social link: an empty column looks unfinished */}
        {hasContact && (
          <div>
            <p className="rs-eyebrow mb-4">{t.footer.contact}</p>
            <ul className="space-y-2.5 text-[0.9375rem]">
              {contacts.map((c) => (
                <li key={c.label}>
                  <span className="text-[var(--rs-ink-faint)]">{c.label}: </span>
                  <a className="rs-link--quiet" href={c.href}>{c.value}</a>
                </li>
              ))}
              {socials.map((s) => (
                <li key={s.label}><a className="rs-link--quiet" href={s.href} target="_blank" rel="noopener noreferrer">{s.label}</a></li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <div className="rs-wrap">
        {methods.length > 0 && (
          <div className="border-t border-[var(--rs-line)] py-8">
            <p className="rs-eyebrow mb-4">{t.footer.payments}</p>
            <ul className="flex flex-wrap gap-2.5">
              {methods.map((m) => (
                <li key={m}>
                  <PaymentBadge method={m} label={t.method[m].title} />
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-t border-[var(--rs-line)] py-6 text-xs text-[var(--rs-ink-faint)]">
          <span>© {new Date().getFullYear()} Récolte de Saison · {t.footer.brandOf}</span>
          <span className="rs-italic text-sm">{t.footer.motto}</span>
        </div>
      </div>
    </footer>
  );
}

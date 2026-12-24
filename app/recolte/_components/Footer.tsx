import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { Wordmark } from "./Logo";
import { BranchList, BranchNames } from "./Branches";
import type { Branch } from "../_lib/branches";
import { paymentMethods, type RecolteSite } from "../_lib/data";
import { POLICY_SLUGS, policyTitle } from "../_lib/policies";
import { PaymentBadge } from "./MethodMark";
import { dict } from "../_lib/dict";
import { href as hrefFor, shelfHref, type Lang } from "../_lib/i18n";

export default function Footer({ site, lang, branches }: { site: RecolteSite; lang: Lang; branches: Branch[] }) {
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
        <Wordmark title="Bonne Saison" className="mx-auto mt-7 h-auto w-[clamp(15rem,46vw,36rem)]" />
        <p className="rs-eyebrow mt-8">{t.label.range}</p>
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
          <p className="rs-eyebrow mb-4">Bonne Saison</p>
          <ul className="space-y-2.5 text-[0.9375rem]">
            <li><Link className="rs-link--quiet" href={href("/cau-chuyen")}>{t.nav.story}</Link></li>
            <li><Link className="rs-link--quiet" href={href("/cau-chuyen#mua-vu")}>{t.nav.calendar}</Link></li>
            <li><Link className="rs-link--quiet" href={href("/hoi-dap")}>{t.nav.faq}</Link></li>
            <li><a className="rs-link--quiet" href="https://houseofsenses.vn">House of Senses</a></li>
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
      {/* Every House of Senses branch, folded away until asked for */}
      {branches.length > 0 && (
        <div className="rs-wrap">
          <details className="group border-t border-[var(--rs-line)]">
            <summary className="flex cursor-pointer list-none flex-wrap items-baseline gap-x-8 gap-y-3 py-7 [&::-webkit-details-marker]:hidden">
              <span className="rs-eyebrow w-full lg:w-auto">{t.branches.title} ({branches.length + 1})</span>
              <span className="rs-display w-full min-w-0 text-[1.25rem] sm:w-auto sm:flex-1 leading-snug sm:text-[1.5rem]">
                <BranchNames branches={branches} />
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[0.9375rem]">
                <span className="group-open:hidden">{t.branches.show}</span>
                <span className="hidden group-open:inline">{t.branches.hide}</span>
                <ChevronDown size={16} className="transition-transform duration-300 group-open:rotate-180" />
              </span>
            </summary>
            <div className="pb-12 pt-3">
              <BranchList branches={branches} />
            </div>
          </details>
        </div>
      )}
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
          <span>© {new Date().getFullYear()} Bonne Saison · {t.footer.brandOf}</span>
        </div>
      </div>
    </footer>
  );
}

import Link from "next/link";
import { PackageCheck, RefreshCw, Truck, Wallet } from "lucide-react";
import { dict } from "../_lib/dict";
import { vnd } from "../_lib/format";
import { href, type Lang } from "../_lib/i18n";

/**
 * What every order comes with, next to the buy button: delivery times, free delivery from the
 * CMS threshold, pay on delivery when it is on, and the broken-jar promise. Each line opens the
 * policy that backs it.
 */
export default function ServiceNotes({ lang, freeFrom, cod = true, className = "" }: { lang: Lang; freeFrom?: number | null; cod?: boolean | null; className?: string }) {
  const t = dict(lang).service;
  const rows = [
    { icon: Truck, text: t.delivery, to: "/chinh-sach/giao-hang" },
    freeFrom ? { icon: PackageCheck, text: t.free(vnd(freeFrom, lang)), to: "/chinh-sach/giao-hang" } : null,
    cod !== false ? { icon: Wallet, text: t.cod, to: "/chinh-sach/dieu-khoan" } : null,
    { icon: RefreshCw, text: t.returns, to: "/chinh-sach/doi-tra" },
  ].filter(Boolean) as { icon: typeof Truck; text: string; to: string }[];
  return (
    <ul className={`divide-y divide-[var(--rs-line)] border-y border-[var(--rs-line)] text-[0.875rem] ${className}`}>
      {rows.map(({ icon: Icon, text, to }) => (
        <li key={text}>
          <Link href={href(lang, to)} className="group flex items-center gap-3 py-3 text-[var(--rs-ink-soft)] transition-colors hover:text-[var(--rs-ink)]">
            <Icon size={16} strokeWidth={1.5} className="shrink-0 text-[var(--rs-ink-faint)] transition-colors group-hover:text-[var(--rs-jam)]" aria-hidden />
            {text}
          </Link>
        </li>
      ))}
    </ul>
  );
}

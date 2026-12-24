"use client";

import { useEffect, useState } from "react";
import { getTenantUrl } from "@/app/utils/domain";
import { getOpeningState, hoursSchedule } from "@/app/utils/openingStatus";
import type { Branch } from "../_lib/branches";
import { useLang } from "./Lang";

const DOT = { open: "oklch(62% 0.15 150)", closed: "oklch(60% 0.16 28)", "temporarily-closed": "oklch(74% 0.14 75)", unknown: "transparent" };

/** False until mounted: the time and this host's address are only known in the browser */
function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}

/** "Red Bistro x Butter Club": the shop's name follows its branch, as on the other sites */
export function BranchNames({ branches }: { branches: Branch[] }) {
  return (
    <>
      {branches.map((b) => (
        <span key={b.id}>
          <span className="whitespace-nowrap capitalize">{b.name}</span>
          {b.shop && <span className="whitespace-nowrap capitalize"><span className="lowercase"> x </span>{b.shop.name}</span>}
          ,{" "}
        </span>
      ))}
      <span className="whitespace-nowrap">Bonne Saison</span>
    </>
  );
}

/** Every branch with its status, hours, address and phone, then Bonne Saison itself. `colors`: names in each branch's own colour (light backgrounds only) */
export function BranchList({ branches, colors = false }: { branches: Branch[]; colors?: boolean }) {
  const { t } = useLang();
  const b = t.branches;
  const mounted = useMounted();
  const site = (domain: string) => (mounted ? getTenantUrl(domain) : `https://${domain}.houseofsenses.vn`);
  const kindLabel = { open: b.open, closed: b.closed, "temporarily-closed": b.paused, unknown: "" };
  return (
    <ul className="grid gap-x-10 gap-y-9 text-left text-[0.9375rem] sm:grid-cols-2 lg:grid-cols-3">
      {branches.map((x) => {
        const kind = mounted ? getOpeningState(x.hours).kind : "unknown";
        const home = site(x.domain);
        return (
          <li key={x.id}>
            <p className="rs-display text-[1.375rem] leading-tight">
              <a href={`${home}${x.path}`} className="whitespace-nowrap capitalize underline-offset-4 hover:underline" style={colors ? { color: x.color } : undefined}>{x.name}</a>
              {x.shop && (
                <>
                  {" x "}
                  <a href={`${home}${x.shop.path}`} className="whitespace-nowrap capitalize underline-offset-4 hover:underline" style={colors ? { color: x.shop.color } : undefined}>{x.shop.name}</a>
                </>
              )}
            </p>
            <div className="mt-3 space-y-1.5 text-[var(--rs-ink-soft)]">
              {kindLabel[kind] && (
                <p className="flex items-center gap-2">
                  <span aria-hidden className="h-[7px] w-[7px] shrink-0 rounded-full" style={{ backgroundColor: DOT[kind] }} />
                  {kindLabel[kind]}
                </p>
              )}
              {hoursSchedule(x.hours).map((s) => (
                <p key={s.days ?? "all"} className="tabular-nums">
                  {s.days && <span className="mr-2">{s.days === "Mon–Fri" ? b.weekdays : b.weekend}</span>}
                  {s.hours}
                </p>
              ))}
              {x.address && <p className="text-[var(--rs-ink)]">{x.address}</p>}
              {x.phone && <p><a className="rs-link--quiet" href={`tel:${x.phone.replace(/[^\d+]/g, "")}`}>{x.phone}</a></p>}
              {x.shop?.hours && <p><span className="capitalize">{x.shop.name}</span>: {b.shopHours(x.shop.hours)}</p>}
            </div>
          </li>
        );
      })}
      <li aria-current="true">
        <p className="rs-display text-[1.375rem] leading-tight">Bonne Saison</p>
        <div className="mt-3 space-y-1.5 text-[var(--rs-ink-soft)]">
          <p>{b.here}</p>
          <p className="text-[var(--rs-ink)]">{b.online}</p>
        </div>
      </li>
    </ul>
  );
}

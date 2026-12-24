"use client";

import { useEffect, useState } from "react";
import {
  getBranchStatus,
  getOpeningState,
  hoursSchedule,
  type BranchHours,
  type OpeningKind,
} from "@/app/utils/openingStatus";
import { translate } from "@/app/i18n/translate";
import { useLang } from "@/app/i18n/useT";

const DOT_COLOR: Record<OpeningKind, string> = {
  open: "var(--status-open)",
  closed: "var(--status-closed)",
  "temporarily-closed": "var(--status-paused)",
  unknown: "transparent",
};

/** Current time, refreshed every minute; null until mounted (avoids SSR/client mismatch) */
function useNow(intervalMs = 60_000): Date | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

interface OpeningStatusProps {
  branch: BranchHours;
  /** Also show "until 22:00" / "opens 15:00" */
  showDetail?: boolean;
  /** Also show the full hours, e.g. "15:00–22:00" */
  showHours?: boolean;
  /**
   * "live": open/closed right now ("Open now · until 22:00").
   * "status": "Open" / "Closed" / "We'll be back soon" with the hours
   * ("Closed · 15:00–22:00").
   */
  variant?: "live" | "status";
  className?: string;
}

export default function OpeningStatus({
  branch,
  showDetail = false,
  showHours = false,
  variant = "live",
  className = "",
}: OpeningStatusProps) {
  const now = useNow();
  const lang = useLang();
  const tr = (text: string) => translate(text, lang);
  if (!now) return null;

  if (variant === "status") {
    const status = getBranchStatus(branch, now);
    if (!status.label && !status.hours) return null;
    return (
      <span className={`inline-flex items-center flex-wrap gap-x-1.5 ${className}`}>
        {status.label && (
          <>
            <span
              aria-hidden="true"
              className="inline-block w-[7px] h-[7px] rounded-full shrink-0"
              style={{ backgroundColor: DOT_COLOR[status.kind] }}
            />
            <span>{tr(status.label)}</span>
          </>
        )}
        {status.hours && <Hours branch={branch} separator={!!status.label} tr={tr} />}
      </span>
    );
  }

  const state = getOpeningState(branch, now);
  if (state.kind === "unknown" && !(showHours && state.hours)) return null;

  return (
    <span className={`inline-flex items-center flex-wrap gap-x-1.5 ${className}`}>
      {state.label && (
        <>
          <span
            aria-hidden="true"
            className="inline-block w-[7px] h-[7px] rounded-full shrink-0"
            style={{ backgroundColor: DOT_COLOR[state.kind] }}
          />
          <span>{tr(state.label)}</span>
        </>
      )}
      {showDetail && state.detail && (
        <>
          <span aria-hidden="true">·</span>
          <span>{tr(state.detail)}</span>
        </>
      )}
      {showHours && state.hours && <Hours branch={branch} separator={!!state.label} tr={tr} />}
    </span>
  );
}

/**
 * The hours after the status: on the same line when every day is the same ("· 15:30–23:30"),
 * otherwise weekdays and weekend each on a line of their own under it.
 */
function Hours({ branch, separator, tr }: { branch: BranchHours; separator: boolean; tr: (text: string) => string }) {
  const schedule = hoursSchedule(branch);
  if (!schedule.length) return null;
  if (schedule.length === 1) {
    return (
      <>
        {separator && <span aria-hidden="true">·</span>}
        <span className="whitespace-nowrap">{schedule[0].hours}</span>
      </>
    );
  }
  return (
    <span className="basis-full grid grid-cols-[auto_auto] justify-start gap-x-3 mt-0.5">
      {schedule.map((part) => (
        <span key={part.days} className="contents">
          <span className="whitespace-nowrap">{tr(part.days ?? "")}</span>
          <span className="tabular-nums whitespace-nowrap">{part.hours}</span>
        </span>
      ))}
    </span>
  );
}

/** Weekday and weekend hours, one line each (for places that show them under a sentence) */
export function OpeningHoursLines({ branch, className = "" }: { branch: BranchHours; className?: string }) {
  const lang = useLang();
  const schedule = hoursSchedule(branch);
  if (!schedule.length) return null;
  return (
    <span className={`grid grid-cols-[auto_auto] gap-x-3 ${className}`}>
      {schedule.map((part, i) => (
        <span key={part.days ?? i} className="contents">
          <span className="whitespace-nowrap">{translate(part.days ?? "", lang)}</span>
          <span className="tabular-nums whitespace-nowrap">{part.hours}</span>
        </span>
      ))}
    </span>
  );
}

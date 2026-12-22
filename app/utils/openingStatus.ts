/**
 * Opening status for a branch, from the CMS `status` and `openingHours` fields.
 * Times are evaluated in Vietnam time, where the restaurants are, so a visitor
 * abroad (or with a wrong device clock) still sees the right answer.
 */

export const RESTAURANT_TIME_ZONE = "Asia/Ho_Chi_Minh";

export type OpeningKind = "open" | "closed" | "temporarily-closed" | "unknown";

export interface OpeningState {
  kind: OpeningKind;
  /** Short status, e.g. "Open now", "Closed", "We'll be back soon" */
  label: string;
  /** Supporting detail, e.g. "until 22:00", "opens 15:00" */
  detail?: string;
  /** Normalised hours for display, e.g. "15:00–22:00" */
  hours?: string;
}

interface ParsedHours {
  open: number; // minutes since midnight
  close: number; // minutes since midnight, may exceed 1440 when past midnight
}

/** GraphQL returns "temporarily_closed", REST "temporarily-closed" */
function normalizeStatus(status?: string): string {
  return (status ?? "").trim().toLowerCase().replace(/[\s_]+/g, "-");
}

function toMinutes(hhmm: string): number | null {
  const m = hhmm.trim().match(/^(\d{1,2})(?:[:.h](\d{2})?)?$/i);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2] ?? 0);
  if (h > 24 || min > 59) return null;
  return h * 60 + min;
}

function formatMinutes(total: number): string {
  const t = ((total % 1440) + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}

/** Accepts "15:00–22:00", "15:00 - 22:00", "15h-22h", "18:00 to 02:00" */
export function parseOpeningHours(value?: string): ParsedHours | null {
  if (!value) return null;
  const parts = value.split(/\s*(?:–|—|-|to)\s*/i);
  if (parts.length !== 2) return null;
  const open = toMinutes(parts[0]);
  let close = toMinutes(parts[1]);
  if (open === null || close === null) return null;
  if (close <= open) close += 1440; // closes after midnight
  return { open, close };
}

/** A branch's hours: `openingHours` every day, or Monday to Friday when `weekendHours` is set. */
export type BranchHours = { status?: string; openingHours?: string; weekendHours?: string | null };

const isWeekend = (day: number) => day === 0 || day === 6;

/** The hours text that applies on a day of the week (0 = Sunday … 6 = Saturday). */
export function hoursTextForDay(branch: BranchHours, day: number): string | undefined {
  const weekend = branch.weekendHours?.trim();
  return isWeekend(day) && weekend && parseOpeningHours(weekend) ? weekend : branch.openingHours;
}

/** Day of the week (0 = Sunday) in the restaurants' time zone */
export function restaurantDay(now: Date): number {
  const name = new Intl.DateTimeFormat("en-US", { timeZone: RESTAURANT_TIME_ZONE, weekday: "short" }).format(now);
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(name);
}

/**
 * The hours for display. One line when every day is the same ("15:30–23:30"); otherwise weekdays and
 * weekend separately, e.g. [{ days: "Mon–Fri", hours: "15:30–23:30" }, { days: "Sat–Sun", hours: "16:00–23:30" }].
 */
export function hoursSchedule(branch: BranchHours): { days?: string; hours: string }[] {
  const fmt = (text?: string) => {
    const parsed = parseOpeningHours(text);
    return parsed ? `${formatMinutes(parsed.open)}–${formatMinutes(parsed.close)}` : text?.trim() || "";
  };
  const weekday = fmt(branch.openingHours);
  const weekend = branch.weekendHours?.trim() && parseOpeningHours(branch.weekendHours) ? fmt(branch.weekendHours) : "";
  if (!weekend || weekend === weekday) return weekday ? [{ hours: weekday }] : [];
  return [
    ...(weekday ? [{ days: "Mon–Fri", hours: weekday }] : []),
    { days: "Sat–Sun", hours: weekend },
  ];
}

/** Minutes since midnight right now in the restaurants' time zone */
function restaurantMinutesNow(now: Date): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: RESTAURANT_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return h * 60 + m;
}

export interface BranchStatus {
  kind: OpeningKind;
  /** "Open", "Closed" (outside hours) or "We'll be back soon" (temporarily closed) */
  label: string;
  hours?: string;
}

/**
 * Status line for the branch picker: open/closed against the opening hours,
 * with a friendlier message for branches temporarily closed in the CMS.
 */
export function getBranchStatus(
  branch: BranchHours,
  now: Date = new Date(),
): BranchStatus {
  const state = getOpeningState(branch, now);
  const { hours } = state;

  switch (state.kind) {
    case "temporarily-closed":
      return { kind: state.kind, label: state.label, hours };
    case "closed":
      return { kind: state.kind, label: "Closed", hours };
    case "open":
      return { kind: state.kind, label: "Open", hours };
    default:
      return { kind: "unknown", label: "", hours };
  }
}

export function getOpeningState(
  branch: BranchHours,
  now: Date = new Date(),
): OpeningState {
  const today = restaurantDay(now);
  const parsed = parseOpeningHours(hoursTextForDay(branch, today));
  const yesterday = parseOpeningHours(hoursTextForDay(branch, (today + 6) % 7));
  const tomorrow = parseOpeningHours(hoursTextForDay(branch, (today + 1) % 7));
  const hours =
    hoursSchedule(branch)
      .map((part) => (part.days ? `${part.days} ${part.hours}` : part.hours))
      .join(", ") || undefined;
  const status = normalizeStatus(branch.status);

  // Anything other than "open" set in the CMS overrides the hours
  if (status && status !== "open") {
    // Hours are irrelevant while a branch is temporarily closed, so omit them
    if (status === "temporarily-closed") {
      return { kind: "temporarily-closed", label: "We'll be back soon" };
    }
    const label = status.replace(/-/g, " ");
    return {
      kind: "closed",
      label: label.charAt(0).toUpperCase() + label.slice(1),
      hours,
    };
  }

  if (!parsed) {
    return status === "open"
      ? { kind: "open", label: "Open", hours }
      : { kind: "unknown", label: "", hours };
  }

  const nowMin = restaurantMinutesNow(now);
  // Also consider "yesterday's" window for hours that run past midnight
  const openToday = nowMin >= parsed.open && nowMin < parsed.close;
  const openFromYesterday = !!yesterday && yesterday.close > 1440 && nowMin + 1440 < yesterday.close;
  if (openToday) return { kind: "open", label: "Open now", detail: `until ${formatMinutes(parsed.close)}`, hours };
  if (openFromYesterday) return { kind: "open", label: "Open now", detail: `until ${formatMinutes(yesterday!.close)}`, hours };
  // Closed: the next opening is later today, or tomorrow (whose hours may differ at the weekend)
  const next = nowMin < parsed.open ? parsed.open : (tomorrow ?? parsed).open;
  return { kind: "closed", label: "Closed", detail: `opens ${formatMinutes(next)}`, hours };
}

/**
 * Reservations are off while the CMS marks a branch "closed" or "temporarily
 * closed". Being outside today's hours does not count: guests book ahead.
 */
export function isReservationClosed(branch?: { status?: string } | null): boolean {
  const status = normalizeStatus(branch?.status);
  return status === "closed" || status === "temporarily-closed";
}

/**
 * Days a branch takes no bookings from the website (CMS: Days without bookings, under
 * Reservations). Each record is one day, or a run of days to `to`. The CMS stores them as moments; they are read as
 * calendar days in Vietnam time and compared as "YYYY-MM-DD".
 */
export type ClosedDate = {
  from: string;
  to?: string | null;
  reason?: string | null;
  startTime?: string | null;
  endTime?: string | null;
};
export type ClosedRange = { from: string; to: string; reason?: string };

/** "YYYY-MM-DD" of a moment, in Vietnam time */
export function restaurantDateKey(value: string | Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: RESTAURANT_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value));
}

/** The closed days as day ranges, sorted, without unreadable rows and without records that lock only some hours */
export function closedRanges(rows?: ClosedDate[] | null): ClosedRange[] {
  const out: ClosedRange[] = [];
  for (const row of rows ?? []) {
    if (row?.startTime || row?.endTime) continue;
    if (!row?.from || Number.isNaN(new Date(row.from).getTime())) continue;
    const from = restaurantDateKey(row.from);
    const to = row.to && !Number.isNaN(new Date(row.to).getTime()) ? restaurantDateKey(row.to) : from;
    out.push({ from, to: to < from ? from : to, reason: row.reason?.trim() || undefined });
  }
  return out.sort((a, b) => a.from.localeCompare(b.from));
}

/** The range covering `dateKey` ("YYYY-MM-DD"), if the branch takes no bookings that day */
export function closedRangeOn(ranges: ClosedRange[], dateKey: string): ClosedRange | null {
  return ranges.find((r) => dateKey >= r.from && dateKey <= r.to) ?? null;
}

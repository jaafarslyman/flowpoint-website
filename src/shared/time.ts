// Timezone and calendar helpers. Pure functions: no DOM, no Node APIs.

export interface TzParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

const partsCache = new Map<string, Intl.DateTimeFormat>();

function partsFormatter(tz: string): Intl.DateTimeFormat {
  let f = partsCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    partsCache.set(tz, f);
  }
  return f;
}

export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

export function getTzParts(date: Date | number, tz: string): TzParts {
  const d = typeof date === "number" ? new Date(date) : date;
  const parts = partsFormatter(tz).formatToParts(d);
  const out: TzParts = { year: 0, month: 0, day: 0, hour: 0, minute: 0, second: 0 };
  for (const p of parts) {
    if (p.type === "year") out.year = Number(p.value);
    else if (p.type === "month") out.month = Number(p.value);
    else if (p.type === "day") out.day = Number(p.value);
    else if (p.type === "hour") out.hour = Number(p.value) % 24;
    else if (p.type === "minute") out.minute = Number(p.value);
    else if (p.type === "second") out.second = Number(p.value);
  }
  return out;
}

function asUtcMs(p: TzParts): number {
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
}

function offsetMs(ts: number, tz: string): number {
  const p = getTzParts(ts, tz);
  return asUtcMs(p) - ts;
}

/**
 * Convert a wall-clock time in a timezone to UTC epoch milliseconds.
 * Handles DST changes by refining the offset once.
 */
export function zonedTimeToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  tz: string,
): number {
  const guess = Date.UTC(year, month - 1, day, hour, minute, 0);
  const firstOffset = offsetMs(guess, tz);
  let ts = guess - firstOffset;
  const secondOffset = offsetMs(ts, tz);
  if (secondOffset !== firstOffset) ts = guess - secondOffset;
  return ts;
}

export function parseDateKey(key: string): { year: number; month: number; day: number } {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!m) throw new Error(`Invalid date key: ${key}`);
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) {
    throw new Error(`Invalid date key: ${key}`);
  }
  return { year, month, day };
}

export function isValidDateKey(key: string): boolean {
  try {
    parseDateKey(key);
    return true;
  } catch {
    return false;
  }
}

export function dateKeyFromUtcMs(ms: number): string {
  const d = new Date(ms);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function addDaysToKey(key: string, days: number): string {
  const { year, month, day } = parseDateKey(key);
  return dateKeyFromUtcMs(Date.UTC(year, month - 1, day + days));
}

export function weekdayOfKey(key: string): number {
  const { year, month, day } = parseDateKey(key);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export function dateKeyInTz(date: Date | number, tz: string): string {
  const p = getTzParts(date, tz);
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

export function minutesOfDayInTz(date: Date | number, tz: string): number {
  const p = getTzParts(date, tz);
  return p.hour * 60 + p.minute;
}

export function parseHHMM(value: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(value);
  if (!m) throw new Error(`Invalid time: ${value}`);
  return Number(m[1]) * 60 + Number(m[2]);
}

export function formatDateLong(date: Date | number, tz: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(date));
}

export function formatDateShort(date: Date | number, tz: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    month: "short",
    day: "numeric",
  }).format(new Date(date));
}

export function formatTime(date: Date | number, tz: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(date));
}

export function formatShortTz(tz: string, date: Date | number = Date.now()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    timeZoneName: "short",
  }).formatToParts(new Date(date));
  const name = parts.find((p) => p.type === "timeZoneName")?.value;
  return name ?? tz;
}

/** Zone name for "Times shown in ...". Adds the short form in parentheses only when it
 * differs from the zone name, so "UTC" never renders as "UTC (UTC)". */
export function tzDisplay(tz: string, date: Date | number = Date.now()): string {
  const short = formatShortTz(tz, date);
  return short === tz ? tz : `${tz} (${short})`;
}

export function formatUtc(date: Date | number): string {
  const d = new Date(date);
  const y = d.getUTCFullYear();
  const mo = String(d.getUTCMonth() + 1).padStart(2, "0");
  const da = String(d.getUTCDate()).padStart(2, "0");
  const h = String(d.getUTCHours()).padStart(2, "0");
  const mi = String(d.getUTCMinutes()).padStart(2, "0");
  return `${y}-${mo}-${da} ${h}:${mi} UTC`;
}

export interface DeskConfig {
  ownerTimezone: string;
  workingDays: number[];
  openTime: string;
  closeTime: string;
}

export function isDeskOpen(date: Date | number, config: DeskConfig): boolean {
  const p = getTzParts(date, config.ownerTimezone);
  const weekday = new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay();
  if (!config.workingDays.includes(weekday)) return false;
  const minutes = p.hour * 60 + p.minute;
  return minutes >= parseHHMM(config.openTime) && minutes < parseHHMM(config.closeTime);
}

export function firstName(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return "there";
  return cleaned.split(/\s+/)[0];
}

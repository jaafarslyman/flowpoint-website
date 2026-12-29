// Pure date-picker logic. No DOM, no date library. Dates are YYYY-MM-DD keys in the
// display time zone. All calendar math uses UTC noon or plain Date.UTC fields, so no
// UTC-midnight off-by-one can happen.
import { addDaysToKey, dateKeyInTz, parseDateKey, weekdayOfKey } from "./time.ts";

export { addDaysToKey };

export type PresetId = "next-available" | "tomorrow" | "next-monday" | "next-week" | "pick";

export const PRESETS: ReadonlyArray<{ id: PresetId; label: string }> = [
  { id: "next-available", label: "Next available" },
  { id: "tomorrow", label: "Tomorrow" },
  { id: "next-monday", label: "Next Monday" },
  { id: "next-week", label: "Next week" },
  { id: "pick", label: "Pick a date" },
];

export type Counts = Record<string, number>;

export interface MonthRef {
  year: number;
  month: number; // 1-12
}

export interface DayCell {
  key: string;
  day: number;
  weekday: number; // 0 = Sunday
}

export type GridCell = DayCell | null;

export interface MonthGrid extends MonthRef {
  days: number;
  weeks: GridCell[][];
}

const pad2 = (n: number): string => (n < 10 ? "0" : "") + n;

export function keyOf(year: number, month: number, day: number): string {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function monthOfKey(key: string): MonthRef {
  const { year, month } = parseDateKey(key);
  return { year, month };
}

export function addMonths(m: MonthRef, delta: number): MonthRef {
  const total = m.year * 12 + (m.month - 1) + delta;
  const year = Math.floor(total / 12);
  return { year, month: total - year * 12 + 1 };
}

export function monthDiff(a: MonthRef, b: MonthRef): number {
  return (b.year - a.year) * 12 + (b.month - a.month);
}

export function firstKeyOfMonth(m: MonthRef): string {
  return keyOf(m.year, m.month, 1);
}

export function lastKeyOfMonth(m: MonthRef): string {
  return keyOf(m.year, m.month, daysInMonth(m.year, m.month));
}

/** Week start (0 = Sunday) from Intl.Locale weekInfo. Falls back to Sunday. */
export function weekStartForLocale(locale: string): number {
  try {
    const Loc = (Intl as unknown as { Locale?: new (tag: string) => { weekInfo?: { firstDay?: number }; getWeekInfo?: () => { firstDay?: number } } }).Locale;
    if (typeof Loc === "function") {
      const li = new Loc(locale);
      const info = li.weekInfo ?? (typeof li.getWeekInfo === "function" ? li.getWeekInfo() : undefined);
      const first = info?.firstDay;
      // Intl uses 1 = Monday ... 7 = Sunday.
      if (typeof first === "number" && first >= 1 && first <= 7) return first % 7;
    }
  } catch {
    /* fall through */
  }
  return 0;
}

/** Build a month grid with leading and trailing blank cells, weeks starting at weekStart. */
export function buildMonthGrid(year: number, month: number, weekStart = 0): MonthGrid {
  const days = daysInMonth(year, month);
  const firstWeekday = weekdayOfKey(keyOf(year, month, 1));
  const lead = (firstWeekday - weekStart + 7) % 7;
  const cells: GridCell[] = [];
  for (let i = 0; i < lead; i += 1) cells.push(null);
  for (let d = 1; d <= days; d += 1) {
    cells.push({ key: keyOf(year, month, d), day: d, weekday: (firstWeekday + d - 1) % 7 });
  }
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: GridCell[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return { year, month, days, weeks };
}

const MONTH_WORDS = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
];
const DAY_WORDS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

function monthFromWord(word: string): number {
  if (word.length < 3) return 0;
  for (let i = 0; i < 12; i += 1) {
    if (MONTH_WORDS[i] === word || MONTH_WORDS[i].slice(0, 3) === word) return i + 1;
  }
  return 0;
}

function dayFromWord(word: string): number {
  const w = word.endsWith("s") && word.length > 3 ? word.slice(0, -1) : word;
  if (w.length < 3) return -1;
  for (let i = 0; i < 7; i += 1) {
    if (DAY_WORDS[i] === w || DAY_WORDS[i].slice(0, 3) === w) return i;
  }
  return -1;
}

function fullYear(y: number): number {
  return y < 100 ? 2000 + y : y;
}

function makeKey(year: number, month: number, day: number): string | null {
  if (!Number.isInteger(year) || year < 1900 || year > 2200) return null;
  if (!Number.isInteger(month) || month < 1 || month > 12) return null;
  if (!Number.isInteger(day) || day < 1 || day > daysInMonth(year, month)) return null;
  return keyOf(year, month, day);
}

/**
 * Parse a typed date. Accepts "today", "tomorrow", "next monday", "Dec 29",
 * "December 29, 2026", "12/29/2026", "12/29", "29 Dec 2026", "29 December" and
 * "2026-12-29". A missing year means the current year, or the next year if that
 * day has already passed. Returns a YYYY-MM-DD key or null.
 */
export function parseTypedDate(input: string, todayKey: string): string | null {
  const raw = input.toLowerCase().replace(/[.,]/g, " ").replace(/\s+/g, " ").trim();
  if (!raw) return null;
  if (raw === "today") return todayKey;
  if (raw === "tomorrow") return addDaysToKey(todayKey, 1);

  const rel = /^next ([a-z]+)$/.exec(raw);
  if (rel) {
    const target = dayFromWord(rel[1]);
    if (target < 0) return null;
    const todayWd = weekdayOfKey(todayKey);
    return addDaysToKey(todayKey, ((target - todayWd + 7) % 7) || 7);
  }

  const todayYear = parseDateKey(todayKey).year;
  const withYear = (y: number | undefined): number => (y === undefined ? todayYear : fullYear(y));
  const fixPast = (key: string, hadYear: boolean): string => (!hadYear && key < todayKey ? keyOf(todayYear + 1, Number(key.slice(5, 7)), Number(key.slice(8, 10))) : key);

  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(raw);
  if (m) return makeKey(Number(m[1]), Number(m[2]), Number(m[3]));

  m = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/.exec(raw);
  if (m) {
    let a = Number(m[1]);
    let b = Number(m[2]);
    if (a > 12 && b <= 12) {
      const t = a;
      a = b;
      b = t;
    }
    const key = makeKey(withYear(m[3] === undefined ? undefined : Number(m[3])), a, b);
    return key ? fixPast(key, m[3] !== undefined) : null;
  }

  m = /^([a-z]+) (\d{1,2})(?: (\d{2,4}))?$/.exec(raw);
  if (m) {
    const month = monthFromWord(m[1]);
    if (!month) return null;
    const key = makeKey(withYear(m[3] === undefined ? undefined : Number(m[3])), month, Number(m[2]));
    return key ? fixPast(key, m[3] !== undefined) : null;
  }

  m = /^(\d{1,2}) ([a-z]+)(?: (\d{2,4}))?$/.exec(raw);
  if (m) {
    const month = monthFromWord(m[2]);
    if (!month) return null;
    const key = makeKey(withYear(m[3] === undefined ? undefined : Number(m[3])), month, Number(m[1]));
    return key ? fixPast(key, m[3] !== undefined) : null;
  }

  return null;
}

/** First day on or after fromKey with at least one opening, capped at lastKey. */
export function findNextAvailable(fromKey: string, counts: Counts, lastKey?: string): string | null {
  let key = fromKey;
  for (let i = 0; i < 3700; i += 1) {
    if (lastKey && key > lastKey) return null;
    if ((counts[key] ?? 0) > 0) return key;
    const next = addDaysToKey(key, 1);
    if (next === key) break;
    key = next;
  }
  return null;
}

/** The calendar day a preset points at (null for "Pick a date"). */
export function presetKey(id: PresetId, todayKey: string): string | null {
  const todayWd = weekdayOfKey(todayKey);
  switch (id) {
    case "tomorrow":
      return addDaysToKey(todayKey, 1);
    case "next-monday":
      return addDaysToKey(todayKey, ((1 - todayWd + 7) % 7) || 7);
    case "next-week":
      return addDaysToKey(todayKey, 7);
    default:
      return null;
  }
}

export interface PresetResolution {
  key: string;
  available: boolean;
}

/** Resolve a preset against availability. "next-available" returns null when no day is open. */
export function resolvePreset(id: PresetId, todayKey: string, counts: Counts, lastKey?: string): PresetResolution | null {
  if (id === "pick") return null;
  if (id === "next-available") {
    const key = findNextAvailable(todayKey, counts, lastKey);
    return key ? { key, available: true } : null;
  }
  const key = presetKey(id, todayKey);
  if (!key) return null;
  const available = (counts[key] ?? 0) > 0 && (!lastKey || key <= lastKey);
  return { key, available };
}

/** Which preset is highlighted for a chosen date. Falls back to "Pick a date". */
export function activePreset(value: string | null, todayKey: string, counts: Counts, lastKey?: string): PresetId {
  if (!value) return "pick";
  for (const id of ["tomorrow", "next-monday", "next-week", "next-available"] as PresetId[]) {
    const res = resolvePreset(id, todayKey, counts, lastKey);
    if (res && res.available && res.key === value) return id;
  }
  return "pick";
}

/**
 * Move the grid focus for a key press. Returns the new date key.
 * Arrow keys move a day or a week, Home/End the start or end of the week,
 * PageUp/PageDown a month, Shift+PageUp/PageDown a year.
 */
export function moveGridFocus(
  key: string,
  keyName: string,
  options: { shiftKey?: boolean; weekStart?: number } = {},
): string {
  const weekStart = options.weekStart ?? 0;
  const { year, month, day } = parseDateKey(key);
  const shift = Boolean(options.shiftKey);
  switch (keyName) {
    case "ArrowLeft":
      return addDaysToKey(key, -1);
    case "ArrowRight":
      return addDaysToKey(key, 1);
    case "ArrowUp":
      return addDaysToKey(key, -7);
    case "ArrowDown":
      return addDaysToKey(key, 7);
    case "Home": {
      const offset = (weekdayOfKey(key) - weekStart + 7) % 7;
      return addDaysToKey(key, -offset);
    }
    case "End": {
      const offset = (weekdayOfKey(key) - weekStart + 7) % 7;
      return addDaysToKey(key, 6 - offset);
    }
    case "PageUp":
    case "PageDown": {
      const delta = (keyName === "PageUp" ? -1 : 1) * (shift ? 12 : 1);
      const next = addMonths({ year, month }, delta);
      return keyOf(next.year, next.month, Math.min(day, daysInMonth(next.year, next.month)));
    }
    default:
      return key;
  }
}

/** True when the month has at least one open day that can still be booked. */
export function monthHasOpenings(m: MonthRef, counts: Counts, todayKey: string, lastKey?: string): boolean {
  const total = daysInMonth(m.year, m.month);
  for (let d = 1; d <= total; d += 1) {
    const key = keyOf(m.year, m.month, d);
    if (key >= todayKey && (!lastKey || key <= lastKey) && (counts[key] ?? 0) > 0) return true;
  }
  return false;
}

/** Count open slots per display-time-zone day. The API data is the only source. */
export function countSlotsByDay(slotsSec: readonly number[], tz: string): Counts {
  const out: Counts = {};
  for (const sec of slotsSec) {
    const key = dateKeyInTz(sec * 1000, tz);
    out[key] = (out[key] ?? 0) + 1;
  }
  return out;
}

/** Open slots grouped per display-time-zone day, sorted by start. */
export function slotsByDay(slotsSec: readonly number[], tz: string): Record<string, number[]> {
  const out: Record<string, number[]> = {};
  for (const sec of slotsSec) {
    const key = dateKeyInTz(sec * 1000, tz);
    const list = out[key] ?? (out[key] = []);
    list.push(sec);
  }
  return out;
}

export type KeyFormat = "long" | "medium" | "short";

/** Format a date key in the display-neutral way: the key itself, no timezone shift. */
export function formatKey(key: string, style: KeyFormat, locale = "en-US"): string {
  const { year, month, day } = parseDateKey(key);
  const date = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  const opts: Intl.DateTimeFormatOptions =
    style === "long"
      ? { weekday: "long", month: "long", day: "numeric", year: "numeric" }
      : style === "medium"
        ? { weekday: "short", month: "short", day: "numeric", year: "numeric" }
        : { weekday: "short", month: "short", day: "numeric" };
  return new Intl.DateTimeFormat(locale, { ...opts, timeZone: "UTC" }).format(date);
}

/** "December 2026" for a month reference. */
export function formatMonth(m: MonthRef, locale = "en-US"): string {
  return new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(m.year, m.month - 1, 15, 12, 0, 0)),
  );
}

/** Short weekday labels in week order from weekStart. */
export function weekdayLabels(weekStart: number, locale = "en-US", style: "narrow" | "short" = "narrow"): string[] {
  const out: string[] = [];
  // 2023-01-01 is a Sunday.
  for (let i = 0; i < 7; i += 1) {
    const wd = (weekStart + i) % 7;
    out.push(
      new Intl.DateTimeFormat(locale, { weekday: style, timeZone: "UTC" }).format(new Date(Date.UTC(2023, 0, 1 + wd, 12, 0, 0))),
    );
  }
  return out;
}

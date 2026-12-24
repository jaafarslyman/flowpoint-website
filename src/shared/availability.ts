import { BOOKING } from "../content/site.ts";
import {
  addDaysToKey,
  dateKeyFromUtcMs,
  isValidDateKey,
  parseDateKey,
  parseHHMM,
  weekdayOfKey,
  zonedTimeToUtc,
} from "./time.ts";

export interface BookingConfig {
  ownerTimezone: string;
  workingDays: number[];
  openTime: string;
  closeTime: string;
  slotMinutes: number;
  bufferMinutes: number;
  minNoticeHours: number;
  windowDays: number;
  blackoutDates: string[];
}

export const DEFAULT_BOOKING_CONFIG: BookingConfig = {
  ownerTimezone: BOOKING.ownerTimezone,
  workingDays: [...BOOKING.workingDays],
  openTime: BOOKING.openTime,
  closeTime: BOOKING.closeTime,
  slotMinutes: BOOKING.slotMinutes,
  bufferMinutes: BOOKING.bufferMinutes,
  minNoticeHours: BOOKING.minNoticeHours,
  windowDays: BOOKING.windowDays,
  blackoutDates: [...BOOKING.blackoutDates],
};

export interface GenerateSlotsOptions {
  from: string;
  to: string;
  now: number;
  bookedStarts?: Iterable<number>;
  config?: BookingConfig;
}

export const MAX_RANGE_DAYS = 31;

/**
 * Generate open slots in UTC epoch seconds for the owner-local date range [from, to].
 * Slots start every slotMinutes + bufferMinutes within owner working hours.
 */
export function generateSlots(options: GenerateSlotsOptions): number[] {
  const config = options.config ?? DEFAULT_BOOKING_CONFIG;
  const { from, to, now } = options;
  if (!isValidDateKey(from) || !isValidDateKey(to)) throw new Error("Invalid date range");
  if (from > to) return [];

  const booked = new Set<number>();
  if (options.bookedStarts) {
    for (const s of options.bookedStarts) booked.add(s);
  }

  const openMinutes = parseHHMM(config.openTime);
  const closeMinutes = parseHHMM(config.closeTime);
  const stepMinutes = config.slotMinutes + config.bufferMinutes;
  const earliest = now + config.minNoticeHours * 3600 * 1000;
  const latest = now + config.windowDays * 24 * 3600 * 1000;

  const slots: number[] = [];
  let dayIndex = 0;
  let key = from;
  while (key <= to && dayIndex < MAX_RANGE_DAYS * 2) {
    dayIndex += 1;
    const weekday = weekdayOfKey(key);
    if (config.workingDays.includes(weekday) && !config.blackoutDates.includes(key)) {
      const { year, month, day } = parseDateKey(key);
      for (let start = openMinutes; start + config.slotMinutes <= closeMinutes; start += stepMinutes) {
        const hour = Math.floor(start / 60);
        const minute = start % 60;
        const startMs = zonedTimeToUtc(year, month, day, hour, minute, config.ownerTimezone);
        if (startMs < earliest || startMs > latest) continue;
        const startSeconds = Math.floor(startMs / 1000);
        if (booked.has(startSeconds)) continue;
        slots.push(startSeconds);
      }
    }
    const next = addDaysToKey(key, 1);
    if (next === key) break;
    key = next;
  }
  slots.sort((a, b) => a - b);
  return slots;
}

/**
 * Check that a UTC epoch-seconds slot is one of the owner's valid slot starts
 * for that local day (ignores notice, window, blackout and bookings).
 */
export function isOwnerSlotStart(slotStart: number, config: BookingConfig = DEFAULT_BOOKING_CONFIG): boolean {
  if (!Number.isFinite(slotStart)) return false;
  const ms = slotStart * 1000;
  if (new Date(ms).getUTCSeconds() !== 0) return false;
  const key = ownerDateKey(ms, config);
  const { year, month, day } = parseDateKey(key);
  const weekday = weekdayOfKey(key);
  if (!config.workingDays.includes(weekday)) return false;
  const openMinutes = parseHHMM(config.openTime);
  const closeMinutes = parseHHMM(config.closeTime);
  const stepMinutes = config.slotMinutes + config.bufferMinutes;
  for (let start = openMinutes; start + config.slotMinutes <= closeMinutes; start += stepMinutes) {
    const t = zonedTimeToUtc(year, month, day, Math.floor(start / 60), start % 60, config.ownerTimezone);
    if (Math.floor(t / 1000) === slotStart) return true;
  }
  return false;
}

/** Owner-local date key for a timestamp. Kept here to avoid a circular import. */
export function ownerDateKey(ms: number, config: BookingConfig = DEFAULT_BOOKING_CONFIG): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: config.ownerTimezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(ms));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "01";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Check that a slot is valid right now: valid start, not blacked out, within notice and window. */
export function isSlotBookable(
  slotStart: number,
  now: number,
  config: BookingConfig = DEFAULT_BOOKING_CONFIG,
): boolean {
  if (!isOwnerSlotStart(slotStart, config)) return false;
  const key = ownerDateKey(slotStart * 1000, config);
  if (config.blackoutDates.includes(key)) return false;
  const ms = slotStart * 1000;
  if (ms < now + config.minNoticeHours * 3600 * 1000) return false;
  if (ms > now + config.windowDays * 24 * 3600 * 1000) return false;
  return true;
}

export function slotsInRangeKeys(fromMs: number, toMs: number): { fromKey: string; toKey: string } {
  return { fromKey: dateKeyFromUtcMs(fromMs), toKey: dateKeyFromUtcMs(toMs) };
}

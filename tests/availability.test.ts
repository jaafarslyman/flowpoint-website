import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_BOOKING_CONFIG,
  generateSlots,
  isOwnerSlotStart,
  isSlotBookable,
  type BookingConfig,
} from "../src/shared/availability.ts";
import {
  addDaysToKey,
  dateKeyInTz,
  formatDateLong,
  formatTime,
  getTzParts,
  isDeskOpen,
  isValidDateKey,
  parseDateKey,
  zonedTimeToUtc,
} from "../src/shared/time.ts";

const cfg: BookingConfig = { ...DEFAULT_BOOKING_CONFIG, blackoutDates: [] };

test("weekday generates 8 slots with 45 minute steps inside owner hours", () => {
  const now = Date.UTC(2026, 2, 8, 12, 0, 0); // Mar 8 2026, after DST start
  const slots = generateSlots({ from: "2026-03-10", to: "2026-03-10", now, config: cfg });
  assert.equal(slots.length, 8);
  // 10:00 EDT = 14:00 UTC, 15:15 EDT = 19:15 UTC
  assert.equal(new Date(slots[0] * 1000).toISOString(), "2026-03-10T14:00:00.000Z");
  assert.equal(new Date(slots[7] * 1000).toISOString(), "2026-03-10T19:15:00.000Z");
  for (let i = 1; i < slots.length; i += 1) {
    assert.equal(slots[i] - slots[i - 1], 45 * 60, "buffer of 15 minutes between 30 minute slots");
  }
});

test("owner offset crosses spring-forward DST correctly", () => {
  const now = Date.UTC(2026, 2, 5, 12, 0, 0);
  const slots = generateSlots({ from: "2026-03-06", to: "2026-03-09", now, config: cfg });
  const friday = slots.filter((s) => dateKeyInTz(s * 1000, "America/New_York") === "2026-03-06");
  const monday = slots.filter((s) => dateKeyInTz(s * 1000, "America/New_York") === "2026-03-09");
  assert.equal(friday.length, 8);
  assert.equal(monday.length, 8);
  assert.equal(new Date(friday[0] * 1000).toISOString(), "2026-03-06T15:00:00.000Z"); // EST UTC-5
  assert.equal(new Date(monday[0] * 1000).toISOString(), "2026-03-09T14:00:00.000Z"); // EDT UTC-4
});

test("owner offset crosses fall-back DST correctly", () => {
  const now = Date.UTC(2026, 9, 28, 12, 0, 0);
  const slots = generateSlots({ from: "2026-10-30", to: "2026-11-02", now, config: cfg });
  const friday = slots.filter((s) => dateKeyInTz(s * 1000, "America/New_York") === "2026-10-30");
  const monday = slots.filter((s) => dateKeyInTz(s * 1000, "America/New_York") === "2026-11-02");
  assert.equal(new Date(friday[0] * 1000).toISOString(), "2026-10-30T14:00:00.000Z"); // EDT
  assert.equal(new Date(monday[0] * 1000).toISOString(), "2026-11-02T15:00:00.000Z"); // EST
});

test("visitor timezone rendering stays at 10:00 AM across owner DST", () => {
  const before = new Date("2026-03-06T15:00:00.000Z");
  const after = new Date("2026-03-09T14:00:00.000Z");
  assert.equal(formatTime(before, "America/New_York"), "10:00 AM");
  assert.equal(formatTime(after, "America/New_York"), "10:00 AM");
  assert.equal(formatTime(before, "Europe/London"), "3:00 PM");
  assert.equal(formatTime(after, "Europe/London"), "2:00 PM");
  assert.match(formatDateLong(after, "America/New_York"), /^Monday, March 9, 2026$/);
});

test("weekends, blackout dates and out-of-hours are excluded", () => {
  const now = Date.UTC(2026, 2, 8, 12, 0, 0);
  const weekend = generateSlots({ from: "2026-03-14", to: "2026-03-15", now, config: cfg });
  assert.deepEqual(weekend, []);
  const blackout = generateSlots({
    from: "2026-03-10",
    to: "2026-03-10",
    now,
    config: { ...cfg, blackoutDates: ["2026-03-10"] },
  });
  assert.deepEqual(blackout, []);
  const custom = generateSlots({
    from: "2026-03-10",
    to: "2026-03-10",
    now,
    config: { ...cfg, openTime: "09:00", closeTime: "11:00" },
  });
  // 9:00, 9:45, 10:30 (ends 11:00) => 3 slots
  assert.equal(custom.length, 3);
  assert.equal(new Date(custom[0] * 1000).toISOString(), "2026-03-10T13:00:00.000Z");
});

test("minimum notice is 12 hours, inclusive at the boundary", () => {
  const slot = Math.floor(Date.UTC(2026, 2, 10, 14, 0, 0) / 1000);
  const tooSoon = generateSlots({
    from: "2026-03-10",
    to: "2026-03-10",
    now: Date.UTC(2026, 2, 10, 3, 0, 0), // 11 hours before
    config: cfg,
  });
  assert.equal(tooSoon.includes(slot), false);
  const atBoundary = generateSlots({
    from: "2026-03-10",
    to: "2026-03-10",
    now: Date.UTC(2026, 2, 10, 2, 0, 0), // exactly 12 hours before
    config: cfg,
  });
  assert.equal(atBoundary.includes(slot), true);
  assert.equal(atBoundary[0], slot);
});

test("booking window is 21 days", () => {
  const now = Date.UTC(2026, 2, 1, 12, 0, 0);
  const inside = generateSlots({ from: "2026-03-20", to: "2026-03-20", now, config: cfg });
  assert.equal(inside.length, 8);
  assert.ok(inside.every((s) => s * 1000 <= now + 21 * 24 * 3600 * 1000));
  const outside = generateSlots({ from: "2026-03-23", to: "2026-03-23", now, config: cfg });
  assert.deepEqual(outside, []);
});

test("booked slot starts are removed without touching neighbors", () => {
  const now = Date.UTC(2026, 2, 8, 12, 0, 0);
  const all = generateSlots({ from: "2026-03-10", to: "2026-03-10", now, config: cfg });
  const booked = generateSlots({ from: "2026-03-10", to: "2026-03-10", now, bookedStarts: [all[2]], config: cfg });
  assert.equal(booked.length, 7);
  assert.equal(booked.includes(all[2]), false);
  assert.equal(booked.includes(all[1]), true);
  assert.equal(booked.includes(all[3]), true);
});

test("slot validation helpers", () => {
  const ten = Math.floor(Date.UTC(2026, 2, 10, 14, 0, 0) / 1000); // 10:00 EDT
  assert.equal(isOwnerSlotStart(ten, cfg), true);
  assert.equal(isOwnerSlotStart(ten + 600, cfg), false);
  const sunday = Math.floor(Date.UTC(2026, 2, 15, 14, 0, 0) / 1000);
  assert.equal(isOwnerSlotStart(sunday, cfg), false);
  const now = ten * 1000 - 13 * 3600 * 1000;
  assert.equal(isSlotBookable(ten, now, cfg), true);
  assert.equal(isSlotBookable(ten, ten * 1000 - 11 * 3600 * 1000, cfg), false);
  assert.equal(isSlotBookable(ten, now, { ...cfg, blackoutDates: ["2026-03-10"] }), false);
  assert.equal(isSlotBookable(ten + 600, now, cfg), false);
});

test("date and timezone helpers", () => {
  assert.equal(addDaysToKey("2026-03-08", 1), "2026-03-09");
  assert.equal(addDaysToKey("2026-12-31", 1), "2027-01-01");
  assert.equal(isValidDateKey("2026-02-29"), false);
  assert.equal(isValidDateKey("2028-02-29"), true);
  assert.throws(() => parseDateKey("2026-13-01"));
  const utc = zonedTimeToUtc(2026, 3, 10, 10, 0, "America/New_York");
  assert.equal(new Date(utc).toISOString(), "2026-03-10T14:00:00.000Z");
  const parts = getTzParts(utc, "America/New_York");
  assert.equal(parts.hour, 10);
  assert.equal(parts.minute, 0);
  // Desk open status in owner timezone: Monday 10:00 EDT open, 16:00 closed
  assert.equal(isDeskOpen(Date.UTC(2026, 2, 9, 14, 0, 0), cfg), true);
  assert.equal(isDeskOpen(Date.UTC(2026, 2, 9, 20, 0, 0), cfg), false);
  assert.equal(isDeskOpen(Date.UTC(2026, 2, 8, 15, 0, 0), cfg), false); // Sunday
});

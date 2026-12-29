import { test } from "node:test";
import assert from "node:assert/strict";
import {
  activePreset,
  addDaysToKey,
  addMonths,
  buildMonthGrid,
  countSlotsByDay,
  daysInMonth,
  findNextAvailable,
  firstKeyOfMonth,
  formatKey,
  formatMonth,
  keyOf,
  lastKeyOfMonth,
  monthHasOpenings,
  moveGridFocus,
  parseTypedDate,
  presetKey,
  resolvePreset,
  weekStartForLocale,
  weekdayLabels,
  type Counts,
} from "../src/shared/datepicker.ts";

test("leap year: 2028-02-29 is a valid cell and 2026-02-29 is not", () => {
  assert.equal(daysInMonth(2028, 2), 29);
  assert.equal(daysInMonth(2026, 2), 28);
  const feb = buildMonthGrid(2028, 2, 0);
  const keys = feb.weeks.flat().filter(Boolean).map((c) => c!.key);
  assert.ok(keys.includes("2028-02-29"));
  assert.equal(keys.length, 29);
  assert.equal(parseTypedDate("Feb 29 2028", "2028-02-01"), "2028-02-29");
  assert.equal(parseTypedDate("2/29/2028", "2028-02-01"), "2028-02-29");
  assert.equal(parseTypedDate("2/29/2026", "2026-02-01"), null);
  // A leap-year page keeps the right cell after PageDown.
  assert.equal(moveGridFocus("2028-01-29", "PageDown"), "2028-02-29");
  assert.equal(moveGridFocus("2028-02-29", "PageDown"), "2028-03-29");
});

test("month and year boundaries", () => {
  const dec = buildMonthGrid(2026, 12, 0);
  const keys = dec.weeks.flat().filter(Boolean).map((c) => c!.key);
  assert.equal(keys[0], "2026-12-01");
  assert.equal(keys[keys.length - 1], "2026-12-31");
  assert.ok(!keys.includes("2027-01-01"));
  assert.equal(moveGridFocus("2026-12-31", "ArrowRight"), "2027-01-01");
  assert.equal(moveGridFocus("2027-01-01", "ArrowLeft"), "2026-12-31");
  assert.equal(moveGridFocus("2026-12-15", "PageDown"), "2027-01-15");
  assert.equal(moveGridFocus("2027-01-31", "PageUp"), "2026-12-31");
  assert.equal(moveGridFocus("2026-12-15", "PageDown", { shiftKey: true }), "2027-12-15");
  assert.equal(moveGridFocus("2026-12-15", "PageUp", { shiftKey: true }), "2025-12-15");
  assert.equal(moveGridFocus("2028-02-29", "PageDown", { shiftKey: true }), "2029-02-28");
  assert.deepEqual(addMonths({ year: 2026, month: 12 }, 1), { year: 2027, month: 1 });
  assert.deepEqual(addMonths({ year: 2027, month: 1 }, -13), { year: 2025, month: 12 });
  assert.equal(lastKeyOfMonth({ year: 2028, month: 2 }), "2028-02-29");
  assert.equal(firstKeyOfMonth({ year: 2027, month: 1 }), "2027-01-01");
  assert.equal(formatMonth({ year: 2027, month: 1 }), "January 2027");
  // Typed date with no year rolls to next year when the day has passed.
  assert.equal(parseTypedDate("Dec 29", "2026-12-30"), "2027-12-29");
  assert.equal(parseTypedDate("Dec 29", "2026-12-28"), "2026-12-29");
  assert.equal(parseTypedDate("12/29", "2026-12-30"), "2027-12-29");
});

test("DST change days in America/New_York keep their keys and counts", () => {
  // 2026-03-08 spring forward and 2026-11-01 fall back in New York.
  for (const key of ["2026-03-08", "2026-11-01"]) {
    assert.equal(addDaysToKey(key, 1), addDaysToKey(key, 0 + 1));
    const grid = buildMonthGrid(Number(key.slice(0, 4)), Number(key.slice(5, 7)), 0);
    const cell = grid.weeks.flat().find((c) => c && c.key === key);
    assert.ok(cell, `${key} is in the grid`);
    assert.equal(formatKey(key, "long"), key === "2026-03-08" ? "Sunday, March 8, 2026" : "Sunday, November 1, 2026");
  }
  // 2026-03-08 10:00 EST is 15:00 UTC; after the change 2026-03-09 10:00 EDT is 14:00 UTC.
  const slots = [
    Math.floor(Date.parse("2026-03-07T15:00:00Z") / 1000), // Mar 7 10:00 EST
    Math.floor(Date.parse("2026-03-07T20:00:00Z") / 1000), // Mar 7 15:00 EST
    Math.floor(Date.parse("2026-03-08T14:30:00Z") / 1000), // Mar 8 10:30 EDT
    Math.floor(Date.parse("2026-03-09T14:00:00Z") / 1000), // Mar 9 10:00 EDT
    Math.floor(Date.parse("2026-10-31T19:00:00Z") / 1000), // Oct 31 15:00 EDT
    Math.floor(Date.parse("2026-11-01T16:00:00Z") / 1000), // Nov 1 11:00 EST
    Math.floor(Date.parse("2026-11-01T22:00:00Z") / 1000), // Nov 1 17:00 EST
  ];
  const ny = countSlotsByDay(slots, "America/New_York");
  assert.deepEqual(ny, {
    "2026-03-07": 2,
    "2026-03-08": 1,
    "2026-03-09": 1,
    "2026-10-31": 1,
    "2026-11-01": 2,
  });
  assert.equal(addDaysToKey("2026-03-07", 2), "2026-03-09");
  assert.equal(addDaysToKey("2026-10-31", 2), "2026-11-02");
});

test("Sunday-first and Monday-first grids", () => {
  // December 2026 starts on a Tuesday.
  const sun = buildMonthGrid(2026, 12, 0);
  assert.equal(sun.weeks.length, 5);
  assert.deepEqual(sun.weeks[0].slice(0, 3).map((c) => (c ? c.day : null)), [null, null, 1]);
  assert.equal(sun.weeks[0][0], null);
  const mon = buildMonthGrid(2026, 12, 1);
  assert.deepEqual(mon.weeks[0].slice(0, 2).map((c) => (c ? c.day : null)), [null, 1]);
  assert.equal(mon.weeks[0][6]?.day, 6);
  assert.equal(mon.weeks[0][0], null);
  // May 2027 starts on a Saturday: Monday-first gives 5 leading blanks.
  assert.equal(buildMonthGrid(2027, 5, 1).weeks[0].filter(Boolean).length, 2);
  assert.equal(buildMonthGrid(2027, 5, 0).weeks.length, 6);
  // Weekday numbers stay true weekdays (Dec 1 2026 is a Tuesday, Dec 7 a Monday).
  assert.equal(sun.weeks[0].find((c) => c?.day === 1)?.weekday, 2);
  assert.equal(mon.weeks[0].find((c) => c?.day === 1)?.weekday, 2);
  assert.equal(sun.weeks.flat().find((c) => c?.key === "2026-12-07")?.weekday, 1);
  assert.equal(mon.weeks.flat().find((c) => c?.key === "2026-12-07")?.weekday, 1);
  // The Monday-first grid puts Dec 7 at the start of row 1; the Sunday-first grid one place later.
  assert.equal(mon.weeks[1][0]?.day, 7);
  assert.equal(sun.weeks[1][1]?.day, 7);
  assert.equal(weekStartForLocale("en-US"), 0);
  assert.equal(weekStartForLocale("de-DE"), 1);
  assert.equal(weekStartForLocale("en-GB"), 1);
  assert.deepEqual(weekdayLabels(0, "en-US"), ["S", "M", "T", "W", "T", "F", "S"]);
  assert.deepEqual(weekdayLabels(1, "en-US"), ["M", "T", "W", "T", "F", "S", "S"]);
  // Home and End follow the week start.
  assert.equal(moveGridFocus("2026-12-29", "Home", { weekStart: 0 }), "2026-12-27");
  assert.equal(moveGridFocus("2026-12-29", "End", { weekStart: 0 }), "2027-01-02");
  assert.equal(moveGridFocus("2026-12-29", "Home", { weekStart: 1 }), "2026-12-28");
  assert.equal(moveGridFocus("2026-12-29", "End", { weekStart: 1 }), "2027-01-03");
});

test("typed dates: each accepted format", () => {
  const today = "2026-12-28"; // Monday
  assert.equal(parseTypedDate("Dec 29", today), "2026-12-29");
  assert.equal(parseTypedDate("december 29", today), "2026-12-29");
  assert.equal(parseTypedDate("Dec 29, 2026", today), "2026-12-29");
  assert.equal(parseTypedDate("Dec 29.", today), "2026-12-29");
  assert.equal(parseTypedDate("12/29/2026", today), "2026-12-29");
  assert.equal(parseTypedDate("12/29", today), "2026-12-29");
  assert.equal(parseTypedDate("29 Dec 2026", today), "2026-12-29");
  assert.equal(parseTypedDate("29 December", today), "2026-12-29");
  assert.equal(parseTypedDate("2026-12-29", today), "2026-12-29");
  assert.equal(parseTypedDate("today", today), "2026-12-28");
  assert.equal(parseTypedDate("Tomorrow", today), "2026-12-29");
  assert.equal(parseTypedDate("  tomorrow ", today), "2026-12-29");
  assert.equal(parseTypedDate("next monday", today), "2027-01-04"); // today is Monday, so a week ahead
  assert.equal(parseTypedDate("next monday", "2026-12-30"), "2027-01-04");
  assert.equal(parseTypedDate("next tuesday", "2026-12-28"), "2026-12-29");
  assert.equal(parseTypedDate("next tue", "2026-12-29"), "2027-01-05");
  // Rejected input.
  assert.equal(parseTypedDate("", today), null);
  assert.equal(parseTypedDate("soon", today), null);
  assert.equal(parseTypedDate("Dec 32", today), null);
  assert.equal(parseTypedDate("13/29/2026", today), null);
  assert.equal(parseTypedDate("Feb 29", today), null);
  assert.equal(parseTypedDate("next someday", today), null);
});

test("presets resolve and highlight", () => {
  const today = "2026-12-28"; // Monday
  const counts: Counts = {
    "2026-12-29": 7, // Tuesday
    "2026-12-31": 3, // Thursday
    "2027-01-04": 8, // Monday
    "2027-01-05": 1,
    "2027-01-11": 8, // Monday next week
  };
  const last = "2027-01-17";
  assert.equal(presetKey("tomorrow", today), "2026-12-29");
  assert.equal(presetKey("next-monday", today), "2027-01-04");
  assert.equal(presetKey("next-week", today), "2027-01-04");
  assert.equal(presetKey("pick", today), null);
  // Next available skips the empty Dec 28, Dec 30 and the weekend.
  assert.deepEqual(resolvePreset("next-available", today, counts, last), { key: "2026-12-29", available: true });
  assert.deepEqual(resolvePreset("tomorrow", today, counts, last), { key: "2026-12-29", available: true });
  assert.deepEqual(resolvePreset("next-monday", today, counts, last), { key: "2027-01-04", available: true });
  assert.deepEqual(resolvePreset("next-week", today, counts, last), { key: "2027-01-04", available: true });
  assert.equal(resolvePreset("pick", today, counts, last), null);
  // When tomorrow is closed the preset still names that day, marked unavailable.
  const sparse: Counts = { "2026-12-31": 3 };
  assert.deepEqual(resolvePreset("tomorrow", today, sparse, last), { key: "2026-12-29", available: false });
  assert.equal(resolvePreset("next-available", today, sparse, last)?.key, "2026-12-31");
  assert.equal(resolvePreset("next-available", today, {}, last), null);
  // next monday with today on a Monday moves a full week ahead.
  assert.equal(presetKey("next-monday", today), "2027-01-04");
  assert.equal(presetKey("next-monday", "2026-12-29"), "2027-01-04");
  // Highlight.
  assert.equal(activePreset("2026-12-29", today, counts, last), "tomorrow");
  assert.equal(activePreset("2027-01-05", today, counts, last), "pick");
  assert.equal(activePreset(today, today, { [today]: 2 }, last), "next-available");
  assert.equal(activePreset("2026-12-31", today, counts, last), "pick");
  assert.equal(activePreset(null, today, counts, last), "pick");
  assert.equal(activePreset("2027-01-04", today, counts, last), "next-monday");
});

test("next available searches across empty months and the year boundary", () => {
  const counts: Counts = {
    "2026-12-31": 2,
    "2027-02-01": 4,
    "2027-02-02": 1,
  };
  assert.equal(findNextAvailable("2026-12-28", counts, "2027-01-17"), "2026-12-31");
  // Nothing open in December or January: the search crosses into February.
  const noDec: Counts = { "2027-02-01": 4 };
  assert.equal(findNextAvailable("2026-12-28", noDec, "2027-02-28"), "2027-02-01");
  assert.equal(monthHasOpenings({ year: 2026, month: 12 }, noDec, "2026-12-28", "2027-02-28"), false);
  assert.equal(monthHasOpenings({ year: 2027, month: 1 }, noDec, "2026-12-28", "2027-02-28"), false);
  assert.equal(monthHasOpenings({ year: 2027, month: 2 }, noDec, "2026-12-28", "2027-02-28"), true);
  // A day before today does not count.
  assert.equal(monthHasOpenings({ year: 2026, month: 12 }, { "2026-12-01": 2 }, "2026-12-28"), false);
  // A day past the booking window does not count.
  assert.equal(monthHasOpenings({ year: 2027, month: 2 }, { "2027-02-01": 2 }, "2026-12-28", "2027-01-17"), false);
  // No opening data at all: never invent one.
  assert.equal(findNextAvailable("2026-12-28", {}, "2027-12-31"), null);
  assert.equal(findNextAvailable("2026-12-28", noDec, "2027-01-31"), null);
});

test("labels for cells and the trigger", () => {
  assert.equal(formatKey("2026-12-29", "long"), "Tuesday, December 29, 2026");
  assert.equal(formatKey("2026-12-29", "medium"), "Tue, Dec 29, 2026");
  assert.equal(formatKey("2026-12-29", "short"), "Tue, Dec 29");
  assert.equal(keyOf(2027, 1, 5), "2027-01-05");
});

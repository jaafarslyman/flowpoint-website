import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cleanText,
  isBotSubmission,
  isValidEmail,
  validateBooking,
  validateContact,
  validateSlotStart,
  validateToken,
  validateUnsubscribe,
} from "../src/shared/validation.ts";
import {
  clientKey,
  constantTimeEqual,
  hmacHex,
  randomToken,
  sha256Hex,
} from "../src/shared/tokens.ts";
import {
  MemoryRateLimiter,
  isAllowed,
  rateLimitKey,
  rateWindowStart,
} from "../src/shared/rate.ts";

const NOW = Date.UTC(2026, 2, 6, 12, 0, 0);

function booking(overrides: Record<string, unknown> = {}) {
  return {
    slot_start: Math.floor(Date.UTC(2026, 2, 9, 14, 0, 0) / 1000),
    name: "Dana Reed",
    email: "Dana@Example.COM",
    agency: "Reed Risk",
    agency_size: "5 to 10",
    ams: "HawkSoft",
    note: "Certificates pile up on Fridays.",
    visitor_tz: "America/Chicago",
    consent: true,
    website: "",
    startedAt: NOW - 5000,
    ...overrides,
  };
}

test("email validation", () => {
  assert.equal(isValidEmail("info@flowpoint.sbs"), true);
  assert.equal(isValidEmail("a.b+tag@sub.example.co"), true);
  assert.equal(isValidEmail("not-an-email"), false);
  assert.equal(isValidEmail("a@b"), false);
  assert.equal(isValidEmail("a b@example.com"), false);
  assert.equal(isValidEmail(`${"a".repeat(250)}@example.com`), false);
  assert.equal(isValidEmail(""), false);
});

test("text cleaning removes control characters and normalizes whitespace", () => {
  assert.equal(cleanText("  hello   world \n next  "), "hello world next");
  assert.equal(cleanText("line one\r\nline two\u0007", true), "line one\nline two");
  assert.equal(cleanText(42), "");
  assert.equal(cleanText(null), "");
});

test("bot checks: honeypot, minimum time and maximum age", () => {
  assert.equal(isBotSubmission({ website: "spam", startedAt: NOW - 5000 }, NOW), true);
  assert.equal(isBotSubmission({ website: "", startedAt: NOW - 100 }, NOW), true);
  assert.equal(isBotSubmission({ website: "", startedAt: NOW - 25 * 3600 * 1000 }, NOW), true);
  assert.equal(isBotSubmission({ website: "", startedAt: 0 }, NOW), true);
  assert.equal(isBotSubmission({ website: "", startedAt: NOW - 2000 }, NOW), false);
});

test("booking validation accepts clean input and sanitizes it", () => {
  const result = validateBooking(booking(), NOW);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.value.email, "dana@example.com");
  assert.equal(result.value.name, "Dana Reed");
  assert.equal(result.value.consent, true);
});

test("booking validation reports every bad field", () => {
  const result = validateBooking(
    booking({
      name: "",
      email: "bad",
      agency: "",
      agency_size: "huge",
      ams: "SomeAMS",
      note: "x".repeat(2001),
      consent: false,
      slot_start: "soon",
      visitor_tz: "Not/AZone",
    }),
    NOW,
  );
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.deepEqual(Object.keys(result.errors).sort(), [
    "agency",
    "agency_size",
    "ams",
    "consent",
    "email",
    "name",
    "note",
    "slot_start",
  ]);
});

test("booking validation flags bots before field checks", () => {
  const result = validateBooking(booking({ website: "http://spam" }), NOW);
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.equal(result.bot, true);
});

test("unknown visitor timezone falls back to UTC", () => {
  const result = validateBooking(booking({ visitor_tz: "Not/AZone" }), NOW);
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.value.visitor_tz, "UTC");
});

test("contact and unsubscribe validation", () => {
  const ok = validateContact(
    { name: "Dana", email: "dana@example.com", agency: "", message: "Hello there", website: "", startedAt: NOW - 4000 },
    NOW,
  );
  assert.equal(ok.ok, true);
  const bad = validateContact({ name: "", email: "no", message: " ", website: "", startedAt: NOW - 4000 }, NOW);
  assert.equal(bad.ok, false);
  if (!bad.ok) assert.deepEqual(Object.keys(bad.errors).sort(), ["email", "message", "name"]);

  const unsub = validateUnsubscribe({ email: "Dana@Example.com", website: "", startedAt: NOW - 3000 }, NOW);
  assert.equal(unsub.ok, true);
  if (unsub.ok) assert.equal(unsub.value.email, "dana@example.com");
  assert.equal(validateUnsubscribe({ email: "nope", website: "", startedAt: NOW - 3000 }, NOW).ok, false);
});

test("token and slot validators", () => {
  assert.equal(validateToken("abcDEF0123456789_-xyz"), "abcDEF0123456789_-xyz");
  assert.equal(validateToken("short"), null);
  assert.equal(validateToken("token with spaces 1234567890"), null);
  assert.equal(validateToken(123), null);
  assert.equal(validateSlotStart("1735689600"), 1735689600);
  assert.equal(validateSlotStart("12.5"), null);
  assert.equal(validateSlotStart(-1), null);
  assert.equal(validateSlotStart("abc"), null);
});

test("token hashing, random tokens and constant time compare", async () => {
  const a = randomToken(16);
  const b = randomToken(16);
  assert.notEqual(a, b);
  assert.match(a, /^[A-Za-z0-9_-]+$/);
  assert.equal(a.length, 22);
  // NIST SHA-256 test vector for "abc"
  assert.equal(await sha256Hex("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  assert.equal(constantTimeEqual("abc", "abc"), true);
  assert.equal(constantTimeEqual("abc", "abd"), false);
  assert.equal(constantTimeEqual("abc", "abcd"), false);
  const key1 = await clientKey("203.0.113.5", "salt-one");
  const key2 = await clientKey("203.0.113.5", "salt-one");
  const key3 = await clientKey("203.0.113.5", "salt-two");
  assert.equal(key1, key2);
  assert.notEqual(key1, key3);
  assert.equal(key1.length, 32);
  assert.notEqual(key1, "203.0.113.5");
  const mac = await hmacHex("secret", "payload");
  assert.equal(mac.length, 64);
  assert.equal(mac, await hmacHex("secret", "payload"));
  assert.notEqual(mac, await hmacHex("secret", "payload2"));
});

test("rate limiter fixed hourly windows", () => {
  const t0 = Date.UTC(2026, 2, 6, 12, 0, 0);
  assert.equal(rateWindowStart(t0 + 59 * 60 * 1000), Math.floor(t0 / 1000));
  assert.equal(rateWindowStart(t0 + 3600 * 1000), Math.floor(t0 / 1000) + 3600);
  assert.equal(isAllowed(0, 5), true);
  assert.equal(isAllowed(4, 5), true);
  assert.equal(isAllowed(5, 5), false);
  const limiter = new MemoryRateLimiter();
  const key = rateLimitKey("booking", "client-hash");
  for (let i = 0; i < 5; i += 1) assert.equal(limiter.hit(key, t0, 5), true);
  assert.equal(limiter.hit(key, t0 + 1000, 5), false);
  assert.equal(limiter.hit(key, t0 + 3600 * 1000, 5), true);
  assert.equal(limiter.hit("other-key", t0, 5), true);
});

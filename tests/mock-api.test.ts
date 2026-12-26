import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { startMockServer } from "../mock-api/server.mjs";
import { sha256Hex } from "../src/shared/tokens.ts";

const NOW = Date.UTC(2026, 2, 6, 12, 0, 0); // Fri Mar 6 2026 12:00 UTC

test("mock API end to end", async (t) => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "flowpoint-test-"));
  const server = await startMockServer({ port: 0, dataDir, now: () => NOW });
  const base = server.url;

  const outboxFiles = (): string[] => fs.readdirSync(server.outboxDir).filter((f) => f.endsWith(".eml"));

  const request = async (
    method: string,
    route: string,
    body?: unknown,
    headers: Record<string, string> = {},
  ): Promise<{ status: number; data: any; text: string }> => {
    const res = await fetch(base + route, {
      method,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let data: any = null;
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
    return { status: res.status, data, text };
  };

  const baseBooking = (overrides: Record<string, unknown> = {}) => ({
    slot_start: 0,
    name: "Dana Reed",
    email: "dana@example.com",
    agency: "Reed Risk",
    agency_size: "5 to 10",
    ams: "HawkSoft",
    note: "Certificates pile up on Fridays.",
    visitor_tz: "America/New_York",
    consent: true,
    website: "",
    startedAt: NOW - 5000,
    ...overrides,
  });

  try {
    await t.test("availability returns open UTC ISO slots, no per-slot queries", async () => {
      const res = await request("GET", "/api/availability?from=2026-03-09&to=2026-03-13");
      assert.equal(res.status, 200);
      assert.equal(res.data.timezone, "America/New_York");
      assert.equal(res.data.slots.length, 40);
      assert.equal(res.data.slots[0], "2026-03-09T14:00:00.000Z");
      assert.equal(res.data.slots.at(-1), "2026-03-13T19:15:00.000Z");
      for (const slot of res.data.slots) assert.match(slot, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.000Z$/);
      const bad = await request("GET", "/api/availability?from=2026-03-13&to=2026-03-09");
      assert.equal(bad.status, 400);
      const tooWide = await request("GET", "/api/availability?from=2026-03-01&to=2026-04-15");
      assert.equal(tooWide.status, 400);
    });

    let slot1 = 0;
    let slot2 = 0;
    let token1 = "";

    await t.test("availability refuses non-JSON and cross-origin POST", async () => {
      const nonJson = await fetch(base + "/api/contact", { method: "POST", headers: { "Content-Type": "text/plain" }, body: "{}" });
      assert.equal(nonJson.status, 400);
      const evil = await request("POST", "/api/contact", { name: "x" }, { Origin: "https://evil.example" });
      assert.equal(evil.status, 403);
      const availabilityRes = await fetch(base + "/api/availability");
      const headers = availabilityRes.headers;
      assert.match(headers.get("content-security-policy") || "", /default-src 'none'/);
      assert.equal(headers.get("x-content-type-options"), "nosniff");
      assert.equal(headers.get("cache-control"), "no-store");
    });

    await t.test("booking validation, honeypot and minimum time", async () => {
      const badEmail = await request("POST", "/api/book", baseBooking({ email: "nope" }), { "x-forwarded-for": "198.51.100.1" });
      assert.equal(badEmail.status, 400);
      assert.equal(badEmail.data.error, "validation");
      assert.ok(badEmail.data.fields.email);

      const honeypot = await request("POST", "/api/book", baseBooking({ website: "spam" }), { "x-forwarded-for": "198.51.100.2" });
      assert.equal(honeypot.status, 400);
      assert.equal(honeypot.data.error, "invalid_request");

      const tooFast = await request("POST", "/api/book", baseBooking({ startedAt: NOW - 100 }), { "x-forwarded-for": "198.51.100.3" });
      assert.equal(tooFast.status, 400);
    });

    await t.test("booking creates row with hashed token and writes two emails", async () => {
      const slots = (await request("GET", "/api/availability?from=2026-03-09&to=2026-03-13")).data.slots;
      slot1 = Math.floor(Date.parse(slots[0]) / 1000);
      slot2 = Math.floor(Date.parse(slots[1]) / 1000);
      const before = outboxFiles().length;
      const res = await request("POST", "/api/book", baseBooking({ slot_start: slot1 }), { "x-forwarded-for": "198.51.100.10" });
      assert.equal(res.status, 200);
      assert.equal(res.data.slot_start, new Date(slot1 * 1000).toISOString());
      assert.ok(res.data.id);
      const manage = new URL(res.data.manage_url);
      token1 = manage.searchParams.get("token") || "";
      assert.ok(token1.length >= 20);
      assert.equal(manage.pathname, "/book/manage/");

      const row = server.state.bookings.find((b: any) => b.id === res.data.id);
      assert.equal(row.status, "confirmed");
      assert.equal(row.slot_end - row.slot_start, 30 * 60);
      assert.equal(row.manage_token_hash, await sha256Hex(token1));
      assert.notEqual(row.manage_token_hash, token1);
      assert.equal(JSON.stringify(server.state).includes(token1), false, "raw token must never be stored");
      assert.equal(outboxFiles().length, before + 2);
    });

    await t.test("double booking the same slot returns slot_taken", async () => {
      const before = outboxFiles().length;
      const res = await request(
        "POST",
        "/api/book",
        baseBooking({ slot_start: slot1, email: "other@example.com", name: "Other Person" }),
        { "x-forwarded-for": "198.51.100.11" },
      );
      assert.equal(res.status, 409);
      assert.equal(res.data.error, "slot_taken");
      assert.equal(server.state.bookings.filter((b: any) => b.slot_start === slot1 && b.status === "confirmed").length, 1);
      assert.equal(outboxFiles().length, before);
    });

    await t.test("GET /api/booking returns public booking only", async () => {
      const res = await request("GET", `/api/booking?token=${encodeURIComponent(token1)}`);
      assert.equal(res.status, 200);
      assert.equal(res.data.booking.email, "dana@example.com");
      assert.equal(res.data.booking.slot_start, new Date(slot1 * 1000).toISOString());
      assert.equal("manage_token_hash" in res.data.booking, false);
      assert.equal(JSON.stringify(res.data).includes(token1), false);
      const bad = await request("GET", "/api/booking?token=not-a-real-token-1234567890");
      assert.equal(bad.status, 404);
    });

    let booking2Id = "";
    let token2 = "";
    const slot3 = (await request("GET", "/api/availability?from=2026-03-09&to=2026-03-13")).data.slots[4];

    await t.test("second booking for collision tests", async () => {
      const res = await request(
        "POST",
        "/api/book",
        baseBooking({ slot_start: Math.floor(Date.parse(slot3) / 1000), email: "second@example.com", name: "Second Person" }),
        { "x-forwarded-for": "198.51.100.12" },
      );
      assert.equal(res.status, 200);
      booking2Id = res.data.id;
      token2 = new URL(res.data.manage_url).searchParams.get("token") || "";
      assert.ok(token2);
    });

    await t.test("reschedule moves the booking and cancels the old row", async () => {
      const newSlot = slot2;
      const before = outboxFiles().length;
      const res = await request(
        "POST",
        "/api/booking/reschedule",
        { token: token1, slot_start: newSlot },
        { "x-forwarded-for": "198.51.100.13" },
      );
      assert.equal(res.status, 200);
      assert.equal(res.data.ok, true);
      assert.equal(res.data.slot_start, new Date(newSlot * 1000).toISOString());
      const oldRow = server.state.bookings.find((b: any) => b.manage_token_hash === (server.state.bookings.find((x: any) => x.email === "dana@example.com" && x.status === "cancelled")?.manage_token_hash));
      assert.ok(oldRow);
      assert.equal(oldRow.status, "cancelled");
      assert.equal(oldRow.ics_sequence, 1);
      assert.equal(oldRow.slot_start, slot1);
      const newRow = server.state.bookings.find((b: any) => b.id === res.data.id);
      assert.equal(newRow.status, "confirmed");
      assert.equal(newRow.slot_start, newSlot);
      assert.notEqual(newRow.manage_token_hash, oldRow.manage_token_hash);
      assert.equal(outboxFiles().length, before + 2);

      // Old token still resolves, now cancelled; new token resolves to the new row.
      const oldView = await request("GET", `/api/booking?token=${encodeURIComponent(token1)}`);
      assert.equal(oldView.data.booking.status, "cancelled");
      token1 = new URL(res.data.manage_url).searchParams.get("token") || "";
      const newView = await request("GET", `/api/booking?token=${encodeURIComponent(token1)}`);
      assert.equal(newView.data.booking.status, "confirmed");
      assert.equal(newView.data.booking.slot_start, new Date(newSlot * 1000).toISOString());
    });

    await t.test("reschedule collision is atomic: old booking stays confirmed", async () => {
      const taken = Math.floor(Date.parse(slot3) / 1000);
      const before = outboxFiles().length;
      const res = await request(
        "POST",
        "/api/booking/reschedule",
        { token: token1, slot_start: taken },
        { "x-forwarded-for": "198.51.100.14" },
      );
      assert.equal(res.status, 409);
      assert.equal(res.data.error, "slot_taken");
      const mine = server.state.bookings.filter((b: any) => b.email === "dana@example.com");
      const active = mine.filter((b: any) => b.status === "confirmed");
      assert.equal(active.length, 1, "exactly one confirmed booking remains");
      assert.equal(active[0].slot_start, slot2);
      const rescheduled = server.state.bookings.find((b: any) => b.id === booking2Id);
      assert.equal(rescheduled.status, "confirmed");
      assert.equal(rescheduled.slot_start, taken);
      assert.equal(outboxFiles().length, before);
    });

    await t.test("cancel is idempotent and invalid tokens return 404", async () => {
      const before = outboxFiles().length;
      const res = await request("POST", "/api/booking/cancel", { token: token1 });
      assert.equal(res.status, 200);
      assert.equal(res.data.status, "cancelled");
      assert.equal(outboxFiles().length, before + 1);
      const again = await request("POST", "/api/booking/cancel", { token: token1 });
      assert.equal(again.status, 200);
      assert.equal(outboxFiles().length, before + 1, "no duplicate email on repeated cancel");
      const bad = await request("POST", "/api/booking/cancel", { token: "invalid-token-1234567890" });
      assert.equal(bad.status, 404);
      const rescheduleCancelled = await request("POST", "/api/booking/reschedule", { token: token1, slot_start: slot2 });
      assert.equal(rescheduleCancelled.status, 404);
    });

    await t.test("contact form saves a message and writes two emails", async () => {
      const before = outboxFiles().length;
      const res = await request(
        "POST",
        "/api/contact",
        {
          name: "Sam Lee",
          email: "sam@example.com",
          agency: "",
          message: "Hello, I have a question.",
          website: "",
          startedAt: NOW - 4000,
        },
        { "x-forwarded-for": "198.51.100.20" },
      );
      assert.equal(res.status, 200);
      assert.equal(res.data.ok, true);
      assert.equal(server.state.contact_messages.length, 1);
      assert.equal(outboxFiles().length, before + 2);
      const bad = await request(
        "POST",
        "/api/contact",
        { name: "Sam", email: "bad", message: "x", website: "", startedAt: NOW - 4000 },
        { "x-forwarded-for": "198.51.100.21" },
      );
      assert.equal(bad.status, 400);
      assert.ok(bad.data.fields.email);
    });

    await t.test("unsubscribe always answers success and stores a lowercased address", async () => {
      const before = outboxFiles().length;
      const payload = { email: "OptOut@Example.com", website: "", startedAt: NOW - 4000 };
      const first = await request("POST", "/api/unsubscribe", payload, { "x-forwarded-for": "198.51.100.30" });
      assert.equal(first.status, 200);
      assert.equal(first.data.ok, true);
      const second = await request("POST", "/api/unsubscribe", { ...payload, email: "nobody@example.com" }, { "x-forwarded-for": "198.51.100.31" });
      assert.equal(second.status, 200);
      assert.deepEqual(second.data, first.data, "no address enumeration");
      assert.ok(server.state.suppression.some((s: any) => s.email === "optout@example.com"));
      assert.equal(outboxFiles().length, before);
      const invalid = await request("POST", "/api/unsubscribe", { email: "nope", website: "", startedAt: NOW - 4000 });
      assert.equal(invalid.status, 400);
    });

    await t.test("booking rate limit: 5 per hour per client key, then 429", async () => {
      const ip = "203.0.113.77";
      for (let i = 0; i < 5; i += 1) {
        const res = await request("POST", "/api/book", baseBooking({}), { "x-forwarded-for": ip });
        assert.equal(res.status, 400, "invalid payload still counts toward the limit");
      }
      const limited = await request("POST", "/api/book", baseBooking({}), { "x-forwarded-for": ip });
      assert.equal(limited.status, 429);
      assert.equal(limited.data.error, "rate_limited");
      // A different client key has its own window.
      const other = await request("POST", "/api/book", baseBooking({}), { "x-forwarded-for": "203.0.113.78" });
      assert.equal(other.status, 400);
    });

    await t.test("contact rate limit: 10 per hour", async () => {
      const ip = "203.0.113.90";
      for (let i = 0; i < 10; i += 1) {
        const res = await request("POST", "/api/contact", {}, { "x-forwarded-for": ip });
        assert.equal(res.status, 400);
      }
      const limited = await request("POST", "/api/contact", {}, { "x-forwarded-for": ip });
      assert.equal(limited.status, 429);
    });

    await t.test("reminders go out once in the 23 to 25 hour window and skip suppressed addresses", async () => {
      const slots = (await request("GET", "/api/availability?from=2026-03-09&to=2026-03-13")).data.slots;
      const slotA = Math.floor(Date.parse(slots[10]) / 1000);
      const slotB = Math.floor(Date.parse(slots[12]) / 1000);
      const bookA = await request(
        "POST",
        "/api/book",
        baseBooking({ slot_start: slotA, email: "remind@example.com", name: "Remind Me" }),
        { "x-forwarded-for": "198.51.100.40" },
      );
      assert.equal(bookA.status, 200);
      const bookB = await request(
        "POST",
        "/api/book",
        baseBooking({ slot_start: slotB, email: "suppressed@example.com", name: "Suppressed Person" }),
        { "x-forwarded-for": "198.51.100.41" },
      );
      assert.equal(bookB.status, 200);
      await request("POST", "/api/unsubscribe", { email: "suppressed@example.com", website: "", startedAt: NOW - 3000 }, { "x-forwarded-for": "198.51.100.42" });

      const beforeA = outboxFiles().length;
      const sentA = server.sendReminders(slotA * 1000 - 24 * 3600 * 1000);
      assert.deepEqual(sentA, [bookA.data.id]);
      assert.equal(outboxFiles().length, beforeA + 1);
      const rowA = server.state.bookings.find((b: any) => b.id === bookA.data.id);
      assert.equal(rowA.reminder_sent, 1);
      // Idempotent: calling again sends nothing.
      assert.deepEqual(server.sendReminders(slotA * 1000 - 24 * 3600 * 1000), []);
      assert.equal(outboxFiles().length, beforeA + 1);

      const beforeB = outboxFiles().length;
      const sentB = server.sendReminders(slotB * 1000 - 24 * 3600 * 1000);
      assert.deepEqual(sentB, [], "suppressed addresses do not receive reminders");
      assert.equal(outboxFiles().length, beforeB);
      const rowB = server.state.bookings.find((b: any) => b.id === bookB.data.id);
      assert.equal(rowB.reminder_sent, 1, "still marked so the cron does not loop");
    });

    await t.test("workload check: consent is required, lead token stored, row inserted and two emails written", async () => {
      const baseWorkload = (overrides: Record<string, unknown> = {}) => ({
        email: "Lead@Example.com",
        answers: { requests: "r1025", minutes: "m1020", redo: "sometimes", handler: "csr", system: "hawksoft" },
        agency_size: "5 to 10",
        state: "tx",
        rate: 30,
        consent: true,
        lead_token: "cold-abc_123",
        website: "",
        startedAt: NOW - 5000,
        ...overrides,
      });
      const before = outboxFiles().length;
      const rowsBefore = server.state.workload_checks.length;

      const noConsent = await request("POST", "/api/workload", baseWorkload({ consent: false }), { "x-forwarded-for": "198.51.100.50" });
      assert.equal(noConsent.status, 400);
      assert.equal(noConsent.data.error, "validation");
      assert.equal(noConsent.data.fields.consent, "required");
      const consentString = await request("POST", "/api/workload", baseWorkload({ consent: "yes" }), { "x-forwarded-for": "198.51.100.50" });
      assert.equal(consentString.status, 400);
      assert.ok(consentString.data.fields.consent);
      const bot = await request("POST", "/api/workload", baseWorkload({ website: "spam" }), { "x-forwarded-for": "198.51.100.50" });
      assert.equal(bot.status, 400);
      assert.equal(bot.data.error, "invalid_request");
      const tooFast = await request("POST", "/api/workload", baseWorkload({ startedAt: NOW - 100 }), { "x-forwarded-for": "198.51.100.50" });
      assert.equal(tooFast.status, 400);
      const badEmail = await request("POST", "/api/workload", baseWorkload({ email: "bad" }), { "x-forwarded-for": "198.51.100.50" });
      assert.equal(badEmail.status, 400);
      assert.equal(badEmail.data.fields.email, "invalid");
      assert.equal(server.state.workload_checks.length, rowsBefore, "rejected submissions write no row");
      assert.equal(outboxFiles().length, before, "rejected submissions write no email");

      const ok = await request("POST", "/api/workload", baseWorkload(), { "x-forwarded-for": "198.51.100.51" });
      assert.equal(ok.status, 200);
      assert.equal(ok.data.ok, true);
      assert.equal(ok.data.emailed, true);
      assert.deepEqual(ok.data.result, {
        weeklyHours: 5.47,
        monthlyHours: 23.68,
        hourlyRate: 30,
        monthlyCost: 710,
        requestsPerWeek: 17.5,
        minutesEach: 15,
        baseWeeklyHours: 4.38,
        redoWeeklyHours: 1.09,
      });
      assert.equal(server.state.workload_checks.length, rowsBefore + 1);
      const row = server.state.workload_checks.at(-1);
      assert.equal(row.email, "lead@example.com", "email stored lowercased");
      assert.equal(row.agency_size, "5 to 10");
      assert.equal(row.state, "TX");
      assert.equal(row.lead_token, "cold-abc_123");
      assert.equal(row.consent_text_version, "workload-consent-2026-12-25");
      assert.equal(row.consent_at, Math.floor(NOW / 1000));
      assert.equal(row.created_at, Math.floor(NOW / 1000));
      assert.deepEqual(JSON.parse(row.answers), {
        requests: "r1025",
        minutes: "m1020",
        redo: "sometimes",
        handler: "csr",
        system: "hawksoft",
      });
      assert.equal(row.base_weekly_hours, 4.38);
      assert.equal(row.redo_weekly_hours, 1.09);
      assert.equal(row.weekly_hours, 5.47);
      assert.equal(row.monthly_hours, 23.68);
      assert.equal(row.hourly_rate, 30);
      assert.equal(row.monthly_cost, 710);

      assert.equal(outboxFiles().length, before + 2);
      const newest = outboxFiles().sort().reverse().slice(0, 2);
      const mail = newest.map((f) => fs.readFileSync(path.join(server.outboxDir, f), "utf8")).join("\n");
      assert.ok(mail.includes("Subject: Your Certificate Workload Check"));
      assert.ok(mail.includes("Subject: New workload check: lead@example.com"));
      assert.ok(mail.includes("To: lead@example.com"));
      assert.ok(mail.includes("To: info@flowpoint.sbs"));
      assert.ok(mail.includes("List-Unsubscribe: <mailto:info@flowpoint.sbs>, <https://flowpoint.sbs/unsubscribe/?email=lead%40example.com>"));
      assert.ok(mail.includes("List-Unsubscribe-Post: List-Unsubscribe=One-Click"));
      assert.ok(mail.includes("List-Unsubscribe=One-Click"));
      assert.ok(mail.includes("This is an estimate. Your number will differ."));
      assert.ok(mail.includes("Lead token: cold-abc_123"));

      // An invalid lead token is ignored, not stored, and never rejects the submission.
      const ignored = await request("POST", "/api/workload", baseWorkload({ email: "second@example.com", lead_token: "bad token!" }), {
        "x-forwarded-for": "198.51.100.52",
      });
      assert.equal(ignored.status, 200);
      assert.equal(server.state.workload_checks.at(-1).lead_token, null);
    });

    await t.test("workload check: a suppressed address still gets its result once and is flagged", async () => {
      // suppressed@example.com was added to the suppression list in the reminders test above.
      assert.ok(server.state.suppression.some((s: any) => s.email === "suppressed@example.com"));
      const before = outboxFiles().length;
      const rowsBefore = server.state.workload_checks.length;
      const res = await request(
        "POST",
        "/api/workload",
        {
          email: "suppressed@example.com",
          answers: { requests: "gt50", minutes: "m30", redo: "often", handler: "owner", system: "other" },
          agency_size: "50 or more",
          state: "CA",
          rate: 30,
          consent: true,
          lead_token: "",
          website: "",
          startedAt: NOW - 5000,
        },
        { "x-forwarded-for": "198.51.100.53" },
      );
      assert.equal(res.status, 200);
      assert.equal(res.data.ok, true);
      assert.equal(res.data.result.monthlyCost, 7794);
      assert.equal(server.state.workload_checks.length, rowsBefore + 1);
      assert.equal(outboxFiles().length, before + 2, "result email and owner notification, once");
      const newest = outboxFiles().sort().reverse().slice(0, 2);
      const mail = newest.map((f) => fs.readFileSync(path.join(server.outboxDir, f), "utf8")).join("\n");
      assert.ok(mail.includes("Subject: Your Certificate Workload Check"));
      assert.ok(mail.includes("Suppressed address: yes"));
      assert.ok(mail.includes("Lead token: (none)"));
    });

    await t.test("workload rate limit: 5 per hour per client key, then 429", async () => {
      const ip = "203.0.113.120";
      for (let i = 0; i < 5; i += 1) {
        const res = await request("POST", "/api/workload", {}, { "x-forwarded-for": ip });
        assert.equal(res.status, 400);
      }
      const limited = await request("POST", "/api/workload", {}, { "x-forwarded-for": ip });
      assert.equal(limited.status, 429);
      assert.equal(limited.data.error, "rate_limited");
      const other = await request("POST", "/api/workload", {}, { "x-forwarded-for": "203.0.113.121" });
      assert.equal(other.status, 400, "a different client key has its own window");
    });

    await t.test("one-click unsubscribe POST adds the address to suppression", async () => {
      const res = await fetch(base + "/unsubscribe/?email=OneClick%40Example.com", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: "List-Unsubscribe=One-Click",
      });
      assert.equal(res.status, 200);
      assert.equal(await res.text(), "");
      assert.ok(server.state.suppression.some((s: any) => s.email === "oneclick@example.com"));
      const badBody = await fetch(base + "/unsubscribe/?email=oneclick%40example.com", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: "nope",
      });
      assert.equal(badBody.status, 400);
      const badEmail = await fetch(base + "/unsubscribe/?email=nope", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: "List-Unsubscribe=One-Click",
      });
      assert.equal(badEmail.status, 400);
    });

    await t.test("dev outbox page lists .eml files and serves their content", async () => {
      const res = await fetch(base + "/__dev/outbox");
      assert.equal(res.status, 200);
      const html = await res.text();
      assert.ok(html.includes("Dev outbox"));
      const files = outboxFiles();
      assert.ok(files.length > 0);
      assert.ok(html.includes(files[0]));
      const fileRes = await fetch(`${base}/__dev/outbox/${encodeURIComponent(files[0])}`);
      const raw = await fileRes.text();
      assert.ok(raw.includes("MIME-Version: 1.0"));
      assert.ok(raw.includes("Subject:"));
      const traversal = await fetch(base + "/__dev/outbox/..%2Fmock.json");
      assert.equal(traversal.status, 404);
    });
  } finally {
    await server.close();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});

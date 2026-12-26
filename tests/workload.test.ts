import { test } from "node:test";
import assert from "node:assert/strict";
import {
  WORKLOAD_CONSENT_TEXT,
  WORKLOAD_CONSENT_VERSION,
  WORKLOAD_MONTH_FACTOR,
  WORKLOAD_RATE_DEFAULT,
  calculateWorkload,
  formatCost,
  formatCount,
  formatHours,
  formulaLines,
  optionForKey,
  optionLabel,
  round2,
  workloadNumbers,
  type WorkloadAnswers,
} from "../src/shared/workload.ts";
import {
  normalizeLeadToken,
  validateWorkload,
} from "../src/shared/validation.ts";
import {
  bookingConfirmation,
  contactAutoReply,
  contactOwnerNotification,
  manageUrlFor,
  ownerBookingNotification,
  privacyUrlFor,
  bookingCancellation,
  bookingReschedule,
  bookingReminder,
  unsubscribeUrlFor,
  workloadOwnerNotification,
  workloadResultEmail,
  type EmailBooking,
} from "../src/shared/emails.ts";
import { CONTACT_EMAIL } from "../src/content/site.ts";

const NOW = Date.UTC(2026, 11, 25, 12, 0, 0);

function answers(requests: string, minutes: string, redo: string): WorkloadAnswers {
  return { requests, minutes, redo, handler: "csr", system: "hawksoft" };
}

/*
 * Sample inputs and expected results.
 * The original free-tool (app.js) computed:
 *   base = requests * minutes / 60
 *   redo = base * redoShare
 *   weekly = base + redo
 *   monthly = weekly * 4.33
 *   cost = monthly * rate
 * with the same assumed values: requests 5 / 17.5 / 37.5 / 60; minutes 7 / 15 / 25 / 40;
 * redo 0.1 / 0.25 / 0.5. Every expected number below is that arithmetic, rounded the way the
 * original rounded it (hours to 2 decimals, cost to whole dollars).
 */
const SAMPLES: {
  name: string;
  requests: string;
  minutes: string;
  redo: string;
  rate: number;
  expected: {
    requests: number;
    minutes: number;
    redoShare: number;
    baseWeekly: number;
    redoWeekly: number;
    weekly: number;
    monthly: number;
    cost: number;
  };
  numbers: {
    weeklyHours: number;
    monthlyHours: number;
    hourlyRate: number;
    monthlyCost: number;
    requestsPerWeek: number;
    minutesEach: number;
    baseWeeklyHours: number;
    redoWeeklyHours: number;
  };
}[] = [
  {
    name: "under 10 requests, under 10 minutes, rarely, $30",
    requests: "lt10",
    minutes: "m10",
    redo: "rarely",
    rate: 30,
    expected: { requests: 5, minutes: 7, redoShare: 0.1, baseWeekly: 0.5833333333333334, redoWeekly: 0.05833333333333334, weekly: 0.6416666666666667, monthly: 2.778416666666667, cost: 83.3525 },
    numbers: { weeklyHours: 0.64, monthlyHours: 2.78, hourlyRate: 30, monthlyCost: 83, requestsPerWeek: 5, minutesEach: 7, baseWeeklyHours: 0.58, redoWeeklyHours: 0.06 },
  },
  {
    name: "10 to 25 requests, 10 to 20 minutes, sometimes, $30",
    requests: "r1025",
    minutes: "m1020",
    redo: "sometimes",
    rate: 30,
    expected: { requests: 17.5, minutes: 15, redoShare: 0.25, baseWeekly: 4.375, redoWeekly: 1.09375, weekly: 5.46875, monthly: 23.6796875, cost: 710.390625 },
    numbers: { weeklyHours: 5.47, monthlyHours: 23.68, hourlyRate: 30, monthlyCost: 710, requestsPerWeek: 17.5, minutesEach: 15, baseWeeklyHours: 4.38, redoWeeklyHours: 1.09 },
  },
  {
    name: "25 to 50 requests, 20 to 30 minutes, often, $30",
    requests: "r2550",
    minutes: "m2030",
    redo: "often",
    rate: 30,
    expected: { requests: 37.5, minutes: 25, redoShare: 0.5, baseWeekly: 15.625, redoWeekly: 7.8125, weekly: 23.4375, monthly: 101.484375, cost: 3044.53125 },
    numbers: { weeklyHours: 23.44, monthlyHours: 101.48, hourlyRate: 30, monthlyCost: 3045, requestsPerWeek: 37.5, minutesEach: 25, baseWeeklyHours: 15.63, redoWeeklyHours: 7.81 },
  },
  {
    name: "50+ requests, 30+ minutes, rarely, $30",
    requests: "gt50",
    minutes: "m30",
    redo: "rarely",
    rate: 30,
    expected: { requests: 60, minutes: 40, redoShare: 0.1, baseWeekly: 40, redoWeekly: 4, weekly: 44, monthly: 190.52, cost: 5715.6 },
    numbers: { weeklyHours: 44, monthlyHours: 190.52, hourlyRate: 30, monthlyCost: 5716, requestsPerWeek: 60, minutesEach: 40, baseWeeklyHours: 40, redoWeeklyHours: 4 },
  },
  {
    name: "10 to 25 requests, 20 to 30 minutes, rarely, $45",
    requests: "r1025",
    minutes: "m2030",
    redo: "rarely",
    rate: 45,
    expected: { requests: 17.5, minutes: 25, redoShare: 0.1, baseWeekly: 7.291666666666667, redoWeekly: 0.7291666666666667, weekly: 8.020833333333334, monthly: 34.73020833333334, cost: 1562.859375 },
    numbers: { weeklyHours: 8.02, monthlyHours: 34.73, hourlyRate: 45, monthlyCost: 1563, requestsPerWeek: 17.5, minutesEach: 25, baseWeeklyHours: 7.29, redoWeeklyHours: 0.73 },
  },
  {
    name: "50+ requests, under 10 minutes, sometimes, $85",
    requests: "gt50",
    minutes: "m10",
    redo: "sometimes",
    rate: 85,
    expected: { requests: 60, minutes: 7, redoShare: 0.25, baseWeekly: 7, redoWeekly: 1.75, weekly: 8.75, monthly: 37.8875, cost: 3220.4375 },
    numbers: { weeklyHours: 8.75, monthlyHours: 37.89, hourlyRate: 85, monthlyCost: 3220, requestsPerWeek: 60, minutesEach: 7, baseWeeklyHours: 7, redoWeeklyHours: 1.75 },
  },
  {
    name: "25 to 50 requests, under 10 minutes, often, $15",
    requests: "r2550",
    minutes: "m10",
    redo: "often",
    rate: 15,
    expected: { requests: 37.5, minutes: 7, redoShare: 0.5, baseWeekly: 4.375, redoWeekly: 2.1875, weekly: 6.5625, monthly: 28.415625, cost: 426.234375 },
    numbers: { weeklyHours: 6.56, monthlyHours: 28.42, hourlyRate: 15, monthlyCost: 426, requestsPerWeek: 37.5, minutesEach: 7, baseWeeklyHours: 4.38, redoWeeklyHours: 2.19 },
  },
  {
    name: "under 10 requests, 30+ minutes, sometimes, $60",
    requests: "lt10",
    minutes: "m30",
    redo: "sometimes",
    rate: 60,
    expected: { requests: 5, minutes: 40, redoShare: 0.25, baseWeekly: 3.3333333333333335, redoWeekly: 0.8333333333333334, weekly: 4.166666666666667, monthly: 18.041666666666668, cost: 1082.5000000000002 },
    numbers: { weeklyHours: 4.17, monthlyHours: 18.04, hourlyRate: 60, monthlyCost: 1083, requestsPerWeek: 5, minutesEach: 40, baseWeeklyHours: 3.33, redoWeeklyHours: 0.83 },
  },
  {
    name: "50+ requests, 30+ minutes, often, $30",
    requests: "gt50",
    minutes: "m30",
    redo: "often",
    rate: 30,
    expected: { requests: 60, minutes: 40, redoShare: 0.5, baseWeekly: 40, redoWeekly: 20, weekly: 60, monthly: 259.8, cost: 7794 },
    numbers: { weeklyHours: 60, monthlyHours: 259.8, hourlyRate: 30, monthlyCost: 7794, requestsPerWeek: 60, minutesEach: 40, baseWeeklyHours: 40, redoWeeklyHours: 20 },
  },
  {
    name: "under 10 requests, under 10 minutes, rarely, $85",
    requests: "lt10",
    minutes: "m10",
    redo: "rarely",
    rate: 85,
    expected: { requests: 5, minutes: 7, redoShare: 0.1, baseWeekly: 0.5833333333333334, redoWeekly: 0.05833333333333334, weekly: 0.6416666666666667, monthly: 2.778416666666667, cost: 236.1654166666667 },
    numbers: { weeklyHours: 0.64, monthlyHours: 2.78, hourlyRate: 85, monthlyCost: 236, requestsPerWeek: 5, minutesEach: 7, baseWeeklyHours: 0.58, redoWeeklyHours: 0.06 },
  },
  {
    name: "25 to 50 requests, 10 to 20 minutes, sometimes, $30",
    requests: "r2550",
    minutes: "m1020",
    redo: "sometimes",
    rate: 30,
    expected: { requests: 37.5, minutes: 15, redoShare: 0.25, baseWeekly: 9.375, redoWeekly: 2.34375, weekly: 11.71875, monthly: 50.7421875, cost: 1522.265625 },
    numbers: { weeklyHours: 11.72, monthlyHours: 50.74, hourlyRate: 30, monthlyCost: 1522, requestsPerWeek: 37.5, minutesEach: 15, baseWeeklyHours: 9.38, redoWeeklyHours: 2.34 },
  },
  {
    name: "10 to 25 requests, 30+ minutes, often, $30",
    requests: "r1025",
    minutes: "m30",
    redo: "often",
    rate: 30,
    expected: { requests: 17.5, minutes: 40, redoShare: 0.5, baseWeekly: 11.666666666666666, redoWeekly: 5.833333333333333, weekly: 17.5, monthly: 75.775, cost: 2273.25 },
    numbers: { weeklyHours: 17.5, monthlyHours: 75.78, hourlyRate: 30, monthlyCost: 2273, requestsPerWeek: 17.5, minutesEach: 40, baseWeeklyHours: 11.67, redoWeeklyHours: 5.83 },
  },
];

test("workload calculation reproduces the original tool for twelve sample inputs", () => {
  assert.equal(SAMPLES.length >= 8, true);
  for (const sample of SAMPLES) {
    const result = calculateWorkload(answers(sample.requests, sample.minutes, sample.redo), sample.rate);
    for (const key of Object.keys(sample.expected) as (keyof typeof sample.expected)[]) {
      const actual = result[key];
      const expected = sample.expected[key];
      assert.ok(Math.abs(actual - expected) < 1e-9, `${sample.name}: ${key} expected ${expected}, got ${actual}`);
    }
    const numbers = workloadNumbers(result, sample.rate);
    assert.deepEqual(numbers, sample.numbers, `${sample.name}: stored numbers`);
  }
});

test("workload options keep the original keys, labels and assumed values", () => {
  assert.deepEqual(
    ["lt10", "r1025", "r2550", "gt50"].map((k) => optionForKey([
      { key: "lt10", label: "Under 10", value: 5 },
      { key: "r1025", label: "10\u201325", value: 17.5 },
      { key: "r2550", label: "25\u201350", value: 37.5 },
      { key: "gt50", label: "50+", value: 60 },
    ], k)?.value),
    [5, 17.5, 37.5, 60],
  );
  assert.equal(optionLabel([
    { key: "rarely", label: "Rarely", value: 0.1 },
    { key: "sometimes", label: "Sometimes", value: 0.25 },
    { key: "often", label: "Often", value: 0.5 },
  ], "sometimes"), "Sometimes");
  assert.equal(WORKLOAD_MONTH_FACTOR, 4.33);
  assert.equal(WORKLOAD_RATE_DEFAULT, 30);
});

test("missing or unknown answers count as zero, as in the original value() helper", () => {
  const result = calculateWorkload({ requests: "nope" }, 30);
  assert.equal(result.requests, 0);
  assert.equal(result.minutes, 0);
  assert.equal(result.weekly, 0);
  assert.equal(result.cost, 0);
  assert.deepEqual(workloadNumbers(result, 30), {
    weeklyHours: 0,
    monthlyHours: 0,
    hourlyRate: 30,
    monthlyCost: 0,
    requestsPerWeek: 0,
    minutesEach: 0,
    baseWeeklyHours: 0,
    redoWeeklyHours: 0,
  });
});

test("display formatting matches the original screen", () => {
  assert.equal(formatCost(710.390625), "$710");
  assert.equal(formatCost(3044.53125), "$3,045");
  assert.equal(formatHours(5.46875), "5.5");
  assert.equal(formatHours(0.6416667), "0.6");
  assert.equal(formatCount(17.5), "17.5");
  assert.equal(formatCount(60), "60");
  assert.equal(formatCount(7), "7");
  assert.equal(round2(5.46875), 5.47);
});

test("the shown formula is the original arithmetic, line by line", () => {
  const result = calculateWorkload(answers("r1025", "m1020", "sometimes"), 30);
  assert.deepEqual(formulaLines(result, 30), [
    "17.5 requests \u00d7 15 min \u00f7 60 = 4.375 h per week",
    "Redo 25%: 4.375 \u00d7 0.25 = 1.094 h per week, added to the base",
    "5.469 h per week \u00d7 $30 \u00d7 4.33 = $710 per month",
  ]);
  const big = calculateWorkload(answers("gt50", "m30", "rarely"), 30);
  assert.deepEqual(formulaLines(big, 30), [
    "60 requests \u00d7 40 min \u00f7 60 = 40 h per week",
    "Redo 10%: 40 \u00d7 0.1 = 4 h per week, added to the base",
    "44 h per week \u00d7 $30 \u00d7 4.33 = $5,716 per month",
  ]);
});

function workloadPayload(overrides: Record<string, unknown> = {}) {
  return {
    email: "Dana@Example.COM",
    answers: { requests: "r1025", minutes: "m1020", redo: "sometimes", handler: "csr", system: "hawksoft" },
    agency_size: "5 to 10",
    state: "tx",
    rate: 30,
    consent: true,
    lead_token: "cold-abc123",
    website: "",
    startedAt: NOW - 5000,
    ...overrides,
  };
}

test("lead token: only 6 to 32 letters, digits, dash or underscore is kept", () => {
  assert.equal(normalizeLeadToken("cold-abc123"), "cold-abc123");
  assert.equal(normalizeLeadToken("A_b-123456"), "A_b-123456");
  assert.equal(normalizeLeadToken("x".repeat(32)), "x".repeat(32));
  assert.equal(normalizeLeadToken("short"), null);
  assert.equal(normalizeLeadToken("x".repeat(33)), null);
  assert.equal(normalizeLeadToken("has space"), null);
  assert.equal(normalizeLeadToken("bad/token"), null);
  assert.equal(normalizeLeadToken(""), null);
  assert.equal(normalizeLeadToken(123456), null);
  assert.equal(normalizeLeadToken(undefined), null);
});

test("workload validation accepts clean input and normalizes it", () => {
  const result = validateWorkload(workloadPayload(), NOW);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.value.email, "dana@example.com");
  assert.equal(result.value.state, "TX");
  assert.equal(result.value.rate, 30);
  assert.equal(result.value.consent, true);
  assert.equal(result.value.lead_token, "cold-abc123");
  assert.equal(result.value.agency_size, "5 to 10");
  assert.deepEqual(result.value.answers, { requests: "r1025", minutes: "m1020", redo: "sometimes", handler: "csr", system: "hawksoft" });
});

test("workload validation rejects consent that is not the boolean true", () => {
  for (const consent of [false, "true", "yes", 1, undefined, null]) {
    const result = validateWorkload(workloadPayload({ consent }), NOW);
    assert.equal(result.ok, false, `consent ${JSON.stringify(consent)} must be rejected`);
    if (!result.ok) assert.equal(result.errors.consent, "required");
  }
});

test("workload validation reports every bad field and ignores a bad lead token", () => {
  const result = validateWorkload(
    workloadPayload({
      email: "bad",
      answers: { requests: "x", minutes: "x", redo: "x", handler: "x", system: "x" },
      agency_size: "200",
      state: "ZZ",
      rate: 86,
      consent: false,
      lead_token: "bad token!",
    }),
    NOW,
  );
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.deepEqual(Object.keys(result.errors).sort(), [
    "agency_size",
    "consent",
    "email",
    "handler",
    "minutes",
    "rate",
    "redo",
    "requests",
    "state",
    "system",
  ]);

  const low = validateWorkload(workloadPayload({ rate: 14 }), NOW);
  assert.equal(low.ok, false);
  if (!low.ok) assert.equal(low.errors.rate, "invalid");
  const nan = validateWorkload(workloadPayload({ rate: "abc" }), NOW);
  assert.equal(nan.ok, false);
  if (!nan.ok) assert.equal(nan.errors.rate, "invalid");

  const token = validateWorkload(workloadPayload({ lead_token: "bad token!" }), NOW);
  assert.equal(token.ok, true);
  if (token.ok) assert.equal(token.value.lead_token, null);

  const defaultRate = validateWorkload(workloadPayload({ rate: undefined }), NOW);
  assert.equal(defaultRate.ok, true);
  if (defaultRate.ok) assert.equal(defaultRate.value.rate, 30);
});

test("workload validation flags bots: honeypot, minimum time and maximum age", () => {
  assert.equal(validateWorkload(workloadPayload({ website: "spam" }), NOW).ok, false);
  const honeypot = validateWorkload(workloadPayload({ website: "spam" }), NOW);
  if (!honeypot.ok) assert.equal(honeypot.bot, true);
  assert.equal(validateWorkload(workloadPayload({ startedAt: NOW - 100 }), NOW).ok, false);
  assert.equal(validateWorkload(workloadPayload({ startedAt: NOW - 25 * 3600 * 1000 }), NOW).ok, false);
  assert.equal(validateWorkload(workloadPayload({ startedAt: 0 }), NOW).ok, false);
  assert.equal(validateWorkload(workloadPayload({ startedAt: NOW - 2000 }), NOW).ok, true);
});

test("the consent record carries the exact text version and wording", () => {
  assert.equal(WORKLOAD_CONSENT_VERSION, "workload-consent-2026-12-25");
  assert.equal(
    WORKLOAD_CONSENT_TEXT,
    "I agree to receive emails from FlowPoint: this result, and a small number of follow-ups about FlowPoint. I can unsubscribe at any time. Privacy policy.",
  );
});

test("result email: exact subject, formula, links and unsubscribe headers", () => {
  const a = answers("r1025", "m1020", "sometimes");
  const result = calculateWorkload(a, 30);
  const msg = workloadResultEmail({ email: "dana@example.com", answers: a, rate: 30, result });
  assert.equal(msg.to, "dana@example.com");
  assert.equal(msg.from, "FlowPoint <info@flowpoint.sbs>");
  assert.equal(msg.replyTo, CONTACT_EMAIL);
  assert.equal(msg.subject, "Your Certificate Workload Check");
  for (const line of [
    "Hello,",
    "Certificate requests per week: 17.5",
    "Minutes per request: 15 min",
    "Redo frequency: Sometimes (25%)",
    "Weekly hours: 5.5",
    "Monthly hours: 23.7",
    "Hourly rate: $30",
    "Estimated cost: $710 per month",
    "How the estimate is calculated:",
    "17.5 requests \u00d7 15 min \u00f7 60 = 4.375 h per week",
    "Redo 25%: 4.375 \u00d7 0.25 = 1.094 h per week, added to the base",
    "5.469 h per week \u00d7 $30 \u00d7 4.33 = $710 per month",
    "This is an estimate. Your number will differ.",
    "Want to talk it through? Book a call: https://flowpoint.sbs/book/",
    "Privacy policy: https://flowpoint.sbs/privacy/",
    "Unsubscribe: https://flowpoint.sbs/unsubscribe/?email=dana%40example.com",
    "FlowPoint AI.",
  ]) {
    assert.ok(msg.text.includes(line), `missing text line: ${line}`);
  }
  assert.equal(privacyUrlFor(), "https://flowpoint.sbs/privacy/");
  assert.equal(unsubscribeUrlFor("dana@example.com"), "https://flowpoint.sbs/unsubscribe/?email=dana%40example.com");
  assert.equal(
    msg.headers?.["List-Unsubscribe"],
    "<mailto:info@flowpoint.sbs>, <https://flowpoint.sbs/unsubscribe/?email=dana%40example.com>",
  );
  assert.equal(msg.headers?.["List-Unsubscribe-Post"], "List-Unsubscribe=One-Click");
  assert.equal(msg.html.includes("<img"), false, "no images or tracking pixels");
  assert.equal(msg.html.includes("http://"), false, "no insecure links");
  assert.ok(msg.html.includes("https://flowpoint.sbs/book/"));
  assert.ok(msg.html.includes("https://flowpoint.sbs/unsubscribe/?email=dana%40example.com"));
  assert.equal(msg.attachments, undefined);
});

test("owner notification carries every field and the lead token", () => {
  const parsed = validateWorkload(workloadPayload({ state: "TX", rate: 45, lead_token: "cold-abc123" }), NOW);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  const input = parsed.value;
  const result = calculateWorkload(input.answers, input.rate);
  const numbers = workloadNumbers(result, input.rate);
  const msg = workloadOwnerNotification({
    id: "chk_TEST123",
    input,
    result,
    numbers,
    consentAt: Math.floor(NOW / 1000),
    suppressed: false,
    emailed: true,
  });
  assert.equal(msg.to, "info@flowpoint.sbs");
  assert.equal(msg.from, "FlowPoint <info@flowpoint.sbs>");
  assert.equal(msg.replyTo, CONTACT_EMAIL);
  assert.equal(msg.subject, "New workload check: dana@example.com");
  for (const needle of [
    "Check id: chk_TEST123",
    "Email: dana@example.com",
    "Agency size: 5 to 10",
    "State: TX",
    "Requests per week: 10\u201325 (assumed 17.5)",
    "Minutes each: 10\u201320 (assumed 15)",
    "Redo frequency: Sometimes (25%)",
    "Who handles them: A CSR",
    "Agency management system: HawkSoft",
    "Hourly rate: $45",
    "Weekly hours: 5.5 (base 4.38, redos 1.09)",
    "Monthly hours: 23.7",
    "Monthly cost: $1,066",
    "Consent: yes (workload-consent-2026-12-25, 2026-12-25T12:00:00.000Z)",
    "Lead token: cold-abc123",
    "Suppressed address: no",
    "Result email sent: yes",
  ]) {
    assert.ok(msg.text.includes(needle), `missing owner field: ${needle}`);
  }

  const anonymous = workloadOwnerNotification({
    id: "chk_TEST124",
    input: { ...input, lead_token: null },
    result,
    numbers,
    consentAt: Math.floor(NOW / 1000),
    suppressed: true,
    emailed: false,
  });
  assert.ok(anonymous.text.includes("Lead token: (none)"));
  assert.ok(anonymous.text.includes("Suppressed address: yes"));
  assert.ok(anonymous.text.includes("Result email sent: no"));
});

test("every FlowPoint address in workload and booking emails is info@flowpoint.sbs", () => {
  const a = answers("gt50", "m30", "often");
  const result = calculateWorkload(a, 30);
  const parsed = validateWorkload(workloadPayload(), NOW);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  const booking: EmailBooking = {
    id: "bkg_TEST",
    slot_start: Math.floor(Date.UTC(2026, 11, 28, 15, 0, 0) / 1000),
    slot_end: Math.floor(Date.UTC(2026, 11, 28, 15, 30, 0) / 1000),
    name: "Dana Reed",
    email: "dana@example.com",
    agency: "Reed Risk",
    agency_size: "5 to 10",
    ams: "HawkSoft",
    note: "",
    visitor_tz: "America/New_York",
    ics_sequence: 0,
  };
  const manageUrl = manageUrlFor("token_abc1234567890");
  const msgs = [
    workloadResultEmail({ email: "dana@example.com", answers: a, rate: 30, result }),
    workloadOwnerNotification({ id: "chk_1", input: parsed.value, result, numbers: workloadNumbers(result, 30), consentAt: 1, suppressed: false, emailed: true }),
    bookingConfirmation(booking, manageUrl),
    ownerBookingNotification(booking, manageUrl, "America/New_York"),
    bookingReminder(booking, manageUrl),
    bookingCancellation(booking, manageUrl),
    bookingReschedule(booking, manageUrl),
    contactAutoReply({ name: "A", email: "a@example.com", agency: "", message: "Hi" }),
    contactOwnerNotification({ name: "A", email: "a@example.com", agency: "", message: "Hi" }),
  ];
  for (const msg of msgs) {
    assert.equal(msg.replyTo, CONTACT_EMAIL);
    assert.ok(msg.from.endsWith(`<${CONTACT_EMAIL}>`), `unexpected from: ${msg.from}`);
    for (const match of msg.text.matchAll(/[A-Za-z0-9._%+-]+@flowpoint\.sbs/gi)) {
      assert.equal(match[0].toLowerCase(), CONTACT_EMAIL, `unexpected FlowPoint address: ${match[0]}`);
    }
  }
});

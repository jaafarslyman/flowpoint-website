/// <reference types="@cloudflare/workers-types" />
import { BOOKING as BOOKING_SITE, SITE_URL } from "../src/content/site.ts";
import {
  DEFAULT_BOOKING_CONFIG,
  generateSlots,
  isSlotBookable,
  type BookingConfig,
} from "../src/shared/availability.ts";
import {
  bookingCancellation,
  bookingConfirmation,
  bookingReminder,
  bookingReschedule,
  contactAutoReply,
  contactOwnerNotification,
  manageUrlFor,
  ownerBookingNotification,
  workloadOwnerNotification,
  workloadResultEmail,
  type EmailMessage,
} from "../src/shared/emails.ts";
import { RATE_LIMITS, rateLimitKey, rateWindowStart } from "../src/shared/rate.ts";
import { reminderWindow } from "../src/shared/reminders.ts";
import { clientKey, hmacHex, randomBookingId, sha256Hex } from "../src/shared/tokens.ts";
import {
  addDaysToKey,
  dateKeyInTz,
  isValidDateKey,
  parseDateKey,
  zonedTimeToUtc,
} from "../src/shared/time.ts";
import { toPublicBooking, type BookingRow } from "../src/shared/types.ts";
import {
  validateBooking,
  validateContact,
  validateSlotStart,
  validateToken,
  validateUnsubscribe,
  validateWorkload,
  isValidEmail,
  normalizeEmail,
} from "../src/shared/validation.ts";
import {
  WORKLOAD_CONSENT_VERSION,
  calculateWorkload,
  workloadNumbers,
  type WorkloadRow,
} from "../src/shared/workload.ts";
import { base64FromUtf8 } from "../src/shared/tokens.ts";
import { SCHEMA_STATEMENTS } from "./schema.ts";

export interface Env {
  DB: D1Database;
  ASSETS?: Fetcher;
  RESEND_API_KEY?: string;
  OWNER_TIMEZONE?: string;
  SITE_URL?: string;
  FROM_ADDRESS?: string;
  OWNER_EMAIL?: string;
  MEETING_LINK?: string;
  CRM_WEBHOOK_URL?: string;
  CRM_WEBHOOK_SECRET?: string;
  IP_HASH_SALT?: string;
  MANAGE_TOKEN_SECRET?: string;
}

const SECURITY_HEADERS: Record<string, string> = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "X-Frame-Options": "DENY",
};

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: SECURITY_HEADERS });
}

function textResponse(body: string, status = 200): Response {
  return new Response(body, {
    status,
    headers: { ...SECURITY_HEADERS, "Content-Type": "text/plain; charset=utf-8" },
  });
}

function bookingConfig(env: Env): BookingConfig {
  return {
    ...DEFAULT_BOOKING_CONFIG,
    ownerTimezone: env.OWNER_TIMEZONE || BOOKING_SITE.ownerTimezone,
  };
}

function siteUrl(env: Env, request?: Request): string {
  if (env.SITE_URL) return env.SITE_URL.replace(/\/$/, "");
  // No explicit SITE_URL (for example on a Sites deployment): use the live origin.
  if (request) {
    try {
      const url = new URL(request.url);
      if (url.protocol === "https:" && url.hostname !== "flowpoint.sbs") return url.origin;
    } catch {
      /* fall through to the configured site URL */
    }
  }
  return SITE_URL.replace(/\/$/, "");
}

let schemaPromise: Promise<void> | null = null;
function ensureSchema(env: Env): Promise<void> {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      for (const statement of SCHEMA_STATEMENTS) {
        await env.DB.prepare(statement).run();
      }
    })().catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }
  return schemaPromise;
}

// Deterministic manage token derived from the booking id and a server secret.
// Only its SHA-256 hash is stored; the raw token is never persisted.
async function manageTokenFor(env: Env, bookingId: string): Promise<string> {
  const secret = env.MANAGE_TOKEN_SECRET || "flowpoint-development-manage-secret";
  return hmacHex(secret, `manage:${bookingId}`);
}

function bookingJson(row: BookingRow): Record<string, unknown> {
  const pub = toPublicBooking(row);
  return {
    ...pub,
    slot_start: new Date(row.slot_start * 1000).toISOString(),
    slot_end: new Date(row.slot_end * 1000).toISOString(),
    created_at: new Date(row.created_at * 1000).toISOString(),
    updated_at: new Date(row.updated_at * 1000).toISOString(),
  };
}

function sameOrigin(request: Request, env: Env): boolean {
  const origin = request.headers.get("Origin");
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host;
    if (originHost === new URL(request.url).host) return true;
    return originHost === new URL(siteUrl(env, request)).host;
  } catch {
    return false;
  }
}

async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  const contentType = request.headers.get("Content-Type") || "";
  if (!contentType.toLowerCase().startsWith("application/json")) return null;
  const length = Number(request.headers.get("Content-Length") || "0");
  if (length > 32768) return null;
  let text: string;
  try {
    text = await request.text();
  } catch {
    return null;
  }
  if (text.length > 32768) return null;
  try {
    const parsed = JSON.parse(text);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return null;
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function sendEmail(env: Env, msg: EmailMessage): Promise<boolean> {
  if (!env.RESEND_API_KEY) return false;
  const payload: Record<string, unknown> = {
    from: msg.from,
    to: [msg.to],
    reply_to: msg.replyTo,
    subject: msg.subject,
    text: msg.text,
    html: msg.html,
  };
  if (msg.attachments && msg.attachments.length > 0) {
    payload.attachments = msg.attachments.map((a) => ({
      filename: a.filename,
      content: base64FromUtf8(a.content),
      content_type: a.contentType,
    }));
  }
  if (msg.headers && Object.keys(msg.headers).length > 0) {
    payload.headers = msg.headers;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      console.error(`Resend error: HTTP ${res.status}`);
      return false;
    }
    return true;
  } catch {
    console.error("Resend request failed");
    return false;
  }
}

async function postCrm(env: Env, type: string, payload: Record<string, unknown>): Promise<void> {
  if (!env.CRM_WEBHOOK_URL) return;
  try {
    const body = JSON.stringify({ type, ...payload, sent_at: new Date().toISOString() });
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (env.CRM_WEBHOOK_SECRET) {
      headers["X-FlowPoint-Signature"] = await hmacHex(env.CRM_WEBHOOK_SECRET, body);
    }
    const res = await fetch(env.CRM_WEBHOOK_URL, { method: "POST", headers, body });
    if (!res.ok) console.error(`CRM webhook HTTP ${res.status}`);
  } catch {
    console.error("CRM webhook failed");
  }
}

async function allowRate(env: Env, action: keyof typeof RATE_LIMITS, ip: string, nowMs: number): Promise<boolean> {
  const salt = env.IP_HASH_SALT || "flowpoint-development-salt";
  const key = rateLimitKey(action, await clientKey(ip, salt));
  const windowStart = rateWindowStart(nowMs);
  const limit = RATE_LIMITS[action];
  try {
    const row = await env.DB.prepare(
      `INSERT INTO rate_limits (key, window_start, count) VALUES (?, ?, 1)
       ON CONFLICT(key, window_start) DO UPDATE SET count = count + 1
       RETURNING count`,
    )
      .bind(key, windowStart)
      .first<{ count: number }>();
    return (row?.count ?? 1) <= limit;
  } catch {
    // Fail closed.
    return false;
  }
}

async function findByToken(env: Env, token: string): Promise<BookingRow | null> {
  const hash = await sha256Hex(token);
  const row = await env.DB.prepare("SELECT * FROM bookings WHERE manage_token_hash = ?").bind(hash).first<BookingRow>();
  if (!row) return null;
  return row;
}

async function findConflicting(env: Env, slotStart: number, excludeId?: string): Promise<boolean> {
  const row = excludeId
    ? await env.DB.prepare("SELECT id FROM bookings WHERE status = 'confirmed' AND slot_start = ? AND id != ?")
        .bind(slotStart, excludeId)
        .first<{ id: string }>()
    : await env.DB.prepare("SELECT id FROM bookings WHERE status = 'confirmed' AND slot_start = ?")
        .bind(slotStart)
        .first<{ id: string }>();
  return Boolean(row);
}

async function handleAvailability(request: Request, env: Env, nowMs: number): Promise<Response> {
  const url = new URL(request.url);
  const config = bookingConfig(env);
  let from = url.searchParams.get("from") || "";
  let to = url.searchParams.get("to") || "";
  if (!from) from = dateKeyInTz(nowMs, config.ownerTimezone);
  if (!to) to = addDaysToKey(from, 6);
  if (!isValidDateKey(from) || !isValidDateKey(to)) return json({ error: "invalid_range" }, 400);
  if (from > to || addDaysToKey(from, 31) < to) return json({ error: "invalid_range" }, 400);

  const fromParts = parseDateKey(from);
  const toParts = parseDateKey(to);
  const fromTs = zonedTimeToUtc(fromParts.year, fromParts.month, fromParts.day, 0, 0, config.ownerTimezone);
  const toNext = parseDateKey(addDaysToKey(to, 1));
  const toTs = zonedTimeToUtc(toNext.year, toNext.month, toNext.day, 0, 0, config.ownerTimezone);

  // One range read of confirmed bookings. No per-slot queries.
  const result = await env.DB.prepare(
    "SELECT slot_start FROM bookings WHERE status = 'confirmed' AND slot_start >= ? AND slot_start < ?",
  )
    .bind(Math.floor(fromTs / 1000), Math.floor(toTs / 1000))
    .all<{ slot_start: number }>();
  const booked = (result.results ?? []).map((r) => r.slot_start);
  const slots = generateSlots({ from, to, now: nowMs, bookedStarts: booked, config });
  return json({
    slots: slots.map((s) => new Date(s * 1000).toISOString()),
    timezone: config.ownerTimezone,
  });
}

async function handleBook(request: Request, env: Env, nowMs: number): Promise<Response> {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (!(await allowRate(env, "booking", ip, nowMs))) return json({ error: "rate_limited" }, 429);
  const raw = await readJson(request);
  if (!raw) return json({ error: "invalid_request" }, 400);
  const parsed = validateBooking(raw, nowMs);
  if (!parsed.ok) {
    if (parsed.bot) return json({ error: "invalid_request" }, 400);
    return json({ error: "validation", fields: parsed.errors }, 400);
  }
  const input = parsed.value;
  const config = bookingConfig(env);
  if (!isSlotBookable(input.slot_start, nowMs, config)) return json({ error: "slot_unavailable" }, 409);
  if (await findConflicting(env, input.slot_start)) return json({ error: "slot_taken" }, 409);

  const id = randomBookingId();
  const token = await manageTokenFor(env, id);
  const hash = await sha256Hex(token);
  const nowSec = Math.floor(nowMs / 1000);
  const row: BookingRow = {
    id,
    slot_start: input.slot_start,
    slot_end: input.slot_start + config.slotMinutes * 60,
    status: "confirmed",
    name: input.name,
    email: input.email,
    agency: input.agency,
    agency_size: input.agency_size,
    ams: input.ams,
    note: input.note,
    visitor_tz: input.visitor_tz,
    manage_token_hash: hash,
    ics_sequence: 0,
    reminder_sent: 0,
    created_at: nowSec,
    updated_at: nowSec,
  };
  try {
    await env.DB.prepare(
      `INSERT INTO bookings (id, slot_start, slot_end, status, name, email, agency, agency_size, ams, note, visitor_tz, manage_token_hash, ics_sequence, reminder_sent, created_at, updated_at)
       VALUES (?, ?, ?, 'confirmed', ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?)`,
    )
      .bind(
        row.id,
        row.slot_start,
        row.slot_end,
        row.name,
        row.email,
        row.agency,
        row.agency_size,
        row.ams,
        row.note,
        row.visitor_tz,
        row.manage_token_hash,
        row.created_at,
        row.updated_at,
      )
      .run();
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (/UNIQUE constraint failed/i.test(message)) return json({ error: "slot_taken" }, 409);
    return json({ error: "server_error" }, 500);
  }

  const manageUrl = `${siteUrl(env, request)}/book/manage/?token=${encodeURIComponent(token)}`;
  const meetingLink = env.MEETING_LINK || "";
  await sendEmail(env, bookingConfirmation(row, manageUrl, meetingLink));
  await sendEmail(env, ownerBookingNotification(row, manageUrl, config.ownerTimezone));
  await postCrm(env, "booking.created", {
    id,
    name: row.name,
    email: row.email,
    agency: row.agency,
    agency_size: row.agency_size,
    ams: row.ams,
    note: row.note,
    slot_start: new Date(row.slot_start * 1000).toISOString(),
    slot_end: new Date(row.slot_end * 1000).toISOString(),
    visitor_tz: row.visitor_tz,
  });
  return json({
    id,
    slot_start: new Date(row.slot_start * 1000).toISOString(),
    manage_url: manageUrl,
  });
}

async function handleGetBooking(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const token = validateToken(url.searchParams.get("token"));
  if (!token) return json({ error: "invalid_token" }, 404);
  const row = await findByToken(env, token);
  if (!row) return json({ error: "invalid_token" }, 404);
  return json({ booking: bookingJson(row) });
}

async function handleCancel(request: Request, env: Env, nowMs: number): Promise<Response> {
  const raw = await readJson(request);
  if (!raw) return json({ error: "invalid_request" }, 400);
  const token = validateToken(raw.token);
  if (!token) return json({ error: "invalid_token" }, 404);
  const row = await findByToken(env, token);
  if (!row) return json({ error: "invalid_token" }, 404);
  if (row.status === "cancelled") return json({ ok: true, status: "cancelled" });
  const nextSequence = row.ics_sequence + 1;
  const nowSec = Math.floor(nowMs / 1000);
  await env.DB.prepare("UPDATE bookings SET status = 'cancelled', ics_sequence = ?, updated_at = ? WHERE id = ? AND status = 'confirmed'")
    .bind(nextSequence, nowSec, row.id)
    .run();
  const updated: BookingRow = { ...row, status: "cancelled", ics_sequence: nextSequence, updated_at: nowSec };
  const manageUrl = `${siteUrl(env, request)}/book/manage/?token=${encodeURIComponent(token)}`;
  await sendEmail(env, bookingCancellation(updated, manageUrl, env.MEETING_LINK || ""));
  return json({ ok: true, status: "cancelled" });
}

async function handleReschedule(request: Request, env: Env, nowMs: number): Promise<Response> {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (!(await allowRate(env, "booking", ip, nowMs))) return json({ error: "rate_limited" }, 429);
  const raw = await readJson(request);
  if (!raw) return json({ error: "invalid_request" }, 400);
  const token = validateToken(raw.token);
  if (!token) return json({ error: "invalid_token" }, 404);
  const newStart = validateSlotStart(raw.slot_start);
  if (newStart === null) return json({ error: "validation", fields: { slot_start: "invalid" } }, 400);
  const row = await findByToken(env, token);
  if (!row || row.status !== "confirmed") return json({ error: "invalid_token" }, 404);
  const config = bookingConfig(env);
  if (newStart === row.slot_start) return json({ error: "slot_unavailable" }, 409);
  if (!isSlotBookable(newStart, nowMs, config)) return json({ error: "slot_unavailable" }, 409);

  const newId = randomBookingId();
  const newToken = await manageTokenFor(env, newId);
  const newHash = await sha256Hex(newToken);
  const nowSec = Math.floor(nowMs / 1000);
  const newRow: BookingRow = {
    ...row,
    id: newId,
    slot_start: newStart,
    slot_end: newStart + config.slotMinutes * 60,
    status: "confirmed",
    manage_token_hash: newHash,
    ics_sequence: 0,
    reminder_sent: 0,
    created_at: nowSec,
    updated_at: nowSec,
  };
  try {
    await env.DB.batch([
      env.DB.prepare("UPDATE bookings SET status = 'cancelled', ics_sequence = ?, updated_at = ? WHERE id = ? AND status = 'confirmed'")
        .bind(row.ics_sequence + 1, nowSec, row.id),
      env.DB.prepare(
        `INSERT INTO bookings (id, slot_start, slot_end, status, name, email, agency, agency_size, ams, note, visitor_tz, manage_token_hash, ics_sequence, reminder_sent, created_at, updated_at)
         VALUES (?, ?, ?, 'confirmed', ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?)`,
      ).bind(
        newRow.id,
        newRow.slot_start,
        newRow.slot_end,
        newRow.name,
        newRow.email,
        newRow.agency,
        newRow.agency_size,
        newRow.ams,
        newRow.note,
        newRow.visitor_tz,
        newRow.manage_token_hash,
        newRow.created_at,
        newRow.updated_at,
      ),
    ]);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (/UNIQUE constraint failed/i.test(message)) return json({ error: "slot_taken" }, 409);
    return json({ error: "server_error" }, 500);
  }
  const manageUrl = `${siteUrl(env, request)}/book/manage/?token=${encodeURIComponent(newToken)}`;
  await sendEmail(env, bookingReschedule(newRow, manageUrl, env.MEETING_LINK || ""));
  await sendEmail(env, ownerBookingNotification(newRow, manageUrl, config.ownerTimezone));
  await postCrm(env, "booking.rescheduled", {
    id: newId,
    previous_id: row.id,
    email: newRow.email,
    slot_start: new Date(newRow.slot_start * 1000).toISOString(),
  });
  return json({
    ok: true,
    id: newId,
    slot_start: new Date(newRow.slot_start * 1000).toISOString(),
    manage_url: manageUrl,
  });
}

async function handleContact(request: Request, env: Env, nowMs: number): Promise<Response> {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (!(await allowRate(env, "contact", ip, nowMs))) return json({ error: "rate_limited" }, 429);
  const raw = await readJson(request);
  if (!raw) return json({ error: "invalid_request" }, 400);
  const parsed = validateContact(raw, nowMs);
  if (!parsed.ok) {
    if (parsed.bot) return json({ error: "invalid_request" }, 400);
    return json({ error: "validation", fields: parsed.errors }, 400);
  }
  const input = parsed.value;
  const id = randomBookingId();
  const nowSec = Math.floor(nowMs / 1000);
  await env.DB.prepare("INSERT INTO contact_messages (id, name, email, agency, message, created_at) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(id, input.name, input.email, input.agency, input.message, nowSec)
    .run();
  await sendEmail(env, contactAutoReply(input));
  await sendEmail(env, contactOwnerNotification(input));
  await postCrm(env, "contact.created", {
    id,
    name: input.name,
    email: input.email,
    agency: input.agency,
    message: input.message,
  });
  return json({ ok: true });
}

async function handleUnsubscribe(request: Request, env: Env, nowMs: number): Promise<Response> {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (!(await allowRate(env, "unsubscribe", ip, nowMs))) return json({ error: "rate_limited" }, 429);
  const raw = await readJson(request);
  if (!raw) return json({ error: "invalid_request" }, 400);
  const parsed = validateUnsubscribe(raw, nowMs);
  if (!parsed.ok) {
    if (parsed.bot) return json({ error: "invalid_request" }, 400);
    return json({ error: "validation", fields: parsed.errors }, 400);
  }
  const nowSec = Math.floor(nowMs / 1000);
  await env.DB.prepare("INSERT INTO suppression (email, created_at, source) VALUES (?, ?, 'unsubscribe') ON CONFLICT(email) DO NOTHING")
    .bind(parsed.value.email, nowSec)
    .run();
  // Always the same response: no address enumeration.
  return json({ ok: true });
}

// Plain-HTML fallback: the form posts as application/x-www-form-urlencoded when
// JavaScript is off. Map the flat fields onto the same shape validateWorkload expects.
function readFormWorkload(text: string): Record<string, unknown> | null {
  if (text.length > 8192) return null;
  const p = new URLSearchParams(text);
  return {
    email: p.get("email") ?? "",
    agency_size: p.get("agency_size") ?? "",
    state: p.get("state") ?? "",
    rate: p.get("rate") ?? "",
    consent: p.get("consent") === "true",
    lead_token: p.get("lead_token") ?? "",
    website: p.get("website") ?? "",
    startedAt: p.get("startedAt") ?? "",
    answers: {
      requests: p.get("requests") ?? "",
      minutes: p.get("minutes") ?? "",
      redo: p.get("redo") ?? "",
      handler: p.get("handler") ?? "",
      system: p.get("system") ?? "",
    },
  };
}

const WORKLOAD_NOJS_HTML = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Check received: FlowPoint AI</title></head>
<body style="font-family: system-ui, sans-serif; max-width: 34rem; margin: 4rem auto; padding: 0 1rem; line-height: 1.6; color: #0A0B0D;">
<h1>Check received.</h1>
<p>Your estimate is on its way by email. If it has not arrived in the next few minutes, write to <a href="mailto:info@flowpoint.sbs">info@flowpoint.sbs</a>.</p>
<p><a href="/">FlowPoint AI home</a></p>
</body></html>`;

async function handleWorkload(request: Request, env: Env, nowMs: number): Promise<Response> {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (!(await allowRate(env, "workload", ip, nowMs))) return json({ error: "rate_limited" }, 429);
  const contentType = (request.headers.get("Content-Type") || "").toLowerCase();
  const noJs = contentType.startsWith("application/x-www-form-urlencoded");
  const raw = noJs ? readFormWorkload(await request.text().catch(() => "")) : await readJson(request);
  if (!raw) return json({ error: "invalid_request" }, 400);
  const parsed = validateWorkload(raw, nowMs);
  if (!parsed.ok) {
    if (noJs) {
      return new Response(WORKLOAD_NOJS_HTML, { status: 400, headers: { "Content-Type": "text/html; charset=utf-8" } });
    }
    if (parsed.bot) return json({ error: "invalid_request" }, 400);
    return json({ error: "validation", fields: parsed.errors }, 400);
  }
  const input = parsed.value;
  const result = calculateWorkload(input.answers, input.rate);
  const numbers = workloadNumbers(result, input.rate);
  const id = randomBookingId();
  const nowSec = Math.floor(nowMs / 1000);
  const row: WorkloadRow = {
    id,
    email: input.email,
    answers: JSON.stringify(input.answers),
    agency_size: input.agency_size,
    state: input.state,
    lead_token: input.lead_token,
    consent_text_version: WORKLOAD_CONSENT_VERSION,
    consent_at: nowSec,
    base_weekly_hours: numbers.baseWeeklyHours,
    redo_weekly_hours: numbers.redoWeeklyHours,
    weekly_hours: numbers.weeklyHours,
    monthly_hours: numbers.monthlyHours,
    hourly_rate: numbers.hourlyRate,
    monthly_cost: numbers.monthlyCost,
    created_at: nowSec,
  };
  // D1 free plan: one insert per submission. No read-back.
  try {
    await env.DB.prepare(
      `INSERT INTO workload_checks (id, email, answers, agency_size, state, lead_token, consent_text_version, consent_at, base_weekly_hours, redo_weekly_hours, weekly_hours, monthly_hours, hourly_rate, monthly_cost, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        row.id,
        row.email,
        row.answers,
        row.agency_size,
        row.state,
        row.lead_token,
        row.consent_text_version,
        row.consent_at,
        row.base_weekly_hours,
        row.redo_weekly_hours,
        row.weekly_hours,
        row.monthly_hours,
        row.hourly_rate,
        row.monthly_cost,
        row.created_at,
      )
      .run();
  } catch {
    return json({ error: "server_error" }, 500);
  }
  // D1 free plan: one suppression read. A suppressed address asked for this result, so it
  // still gets it once (on screen and by email). It is only flagged, never added to a list.
  let suppressed = false;
  try {
    const found = await env.DB.prepare("SELECT email FROM suppression WHERE email = ?").bind(input.email).first();
    suppressed = Boolean(found);
  } catch {
    suppressed = false;
  }
  const emailed = await sendEmail(
    env,
    workloadResultEmail({ email: input.email, answers: input.answers, rate: input.rate, result }),
  );
  await sendEmail(
    env,
    workloadOwnerNotification({ id, input, result, numbers, consentAt: nowSec, suppressed, emailed }),
  );
  await postCrm(env, "workload_check", {
    id,
    email: input.email,
    answers: input.answers,
    agency_size: input.agency_size,
    state: input.state,
    rate: input.rate,
    lead_token: input.lead_token,
    consent_text_version: WORKLOAD_CONSENT_VERSION,
    consent_at: new Date(nowSec * 1000).toISOString(),
    weekly_hours: numbers.weeklyHours,
    monthly_hours: numbers.monthlyHours,
    monthly_cost: numbers.monthlyCost,
    suppressed,
  });
  if (noJs) {
    return new Response(WORKLOAD_NOJS_HTML, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } });
  }
  return json({ ok: true, emailed, result: numbers });
}

// RFC 8058 one-click unsubscribe: the mail provider POSTs List-Unsubscribe=One-Click to
// /unsubscribe/?email=... with no Origin header. Accepts only a valid address.
async function handleOneClickUnsubscribe(request: Request, env: Env, nowMs: number): Promise<Response> {
  const url = new URL(request.url);
  const email = normalizeEmail(url.searchParams.get("email"));
  if (!isValidEmail(email)) return textResponse("Invalid request", 400);
  let body = "";
  try {
    body = await request.text();
  } catch {
    body = "";
  }
  if (body.length > 1024 || !/List-Unsubscribe=One-Click/i.test(body)) return textResponse("Invalid request", 400);
  const nowSec = Math.floor(nowMs / 1000);
  try {
    await env.DB.prepare("INSERT INTO suppression (email, created_at, source) VALUES (?, ?, 'unsubscribe') ON CONFLICT(email) DO NOTHING")
      .bind(email, nowSec)
      .run();
  } catch {
    return textResponse("Server error", 500);
  }
  return textResponse("", 200);
}

async function route(request: Request, env: Env, nowMs: number): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const method = request.method.toUpperCase();

  if (path === "/unsubscribe" && method === "POST") {
    await ensureSchema(env);
    return handleOneClickUnsubscribe(request, env, nowMs);
  }
  if (!path.startsWith("/api/")) {
    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response("Not found", { status: 404 });
  }
  if (method !== "GET" && !sameOrigin(request, env)) return json({ error: "forbidden" }, 403);
  await ensureSchema(env);

  if (path === "/api/availability" && method === "GET") return handleAvailability(request, env, nowMs);
  if (path === "/api/book" && method === "POST") return handleBook(request, env, nowMs);
  if (path === "/api/booking" && method === "GET") return handleGetBooking(request, env);
  if (path === "/api/booking/cancel" && method === "POST") return handleCancel(request, env, nowMs);
  if (path === "/api/booking/reschedule" && method === "POST") return handleReschedule(request, env, nowMs);
  if (path === "/api/contact" && method === "POST") return handleContact(request, env, nowMs);
  if (path === "/api/unsubscribe" && method === "POST") return handleUnsubscribe(request, env, nowMs);
  if (path === "/api/workload" && method === "POST") return handleWorkload(request, env, nowMs);
  if (path.startsWith("/api/")) return json({ error: "not_found" }, 404);
  return json({ error: "not_found" }, 404);
}

async function scheduled(_event: ScheduledEvent, env: Env): Promise<void> {
  const nowMs = Date.now();
  const { fromSec, toSec } = reminderWindow(nowMs);
  const config = bookingConfig(env);
  const due = await env.DB.prepare(
    "SELECT * FROM bookings WHERE status = 'confirmed' AND reminder_sent = 0 AND slot_start >= ? AND slot_start < ?",
  )
    .bind(fromSec, toSec)
    .all<BookingRow>();
  for (const row of due.results ?? []) {
    const suppressed = await env.DB.prepare("SELECT email FROM suppression WHERE email = ?").bind(row.email.toLowerCase()).first();
    if (!suppressed) {
      const token = await manageTokenFor(env, row.id);
      await sendEmail(env, bookingReminder(row, `${siteUrl(env)}/book/manage/?token=${encodeURIComponent(token)}`));
    }
    await env.DB.prepare("UPDATE bookings SET reminder_sent = 1 WHERE id = ? AND reminder_sent = 0").bind(row.id).run();
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    try {
      return await route(request, env, Date.now());
    } catch {
      console.error("Unhandled API error");
      return json({ error: "server_error" }, 500);
    }
  },
  async scheduled(event: ScheduledEvent, env: Env): Promise<void> {
    try {
      await scheduled(event, env);
    } catch {
      console.error("Scheduled handler failed");
    }
  },
};

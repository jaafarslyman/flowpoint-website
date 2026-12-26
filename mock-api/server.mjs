// Local mock API for Termux and offline development.
// Pure Node (node:http). Mirrors the Worker /api contract and writes emails to .data/outbox/*.eml.

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BOOKING, SITE_URL } from "../src/content/site.ts";
import {
  DEFAULT_BOOKING_CONFIG,
  generateSlots,
  isSlotBookable,
} from "../src/shared/availability.ts";
import {
  bookingCancellation,
  bookingConfirmation,
  bookingReminder,
  bookingReschedule,
  contactAutoReply,
  contactOwnerNotification,
  ownerBookingNotification,
  workloadOwnerNotification,
  workloadResultEmail,
} from "../src/shared/emails.ts";
import {
  WORKLOAD_CONSENT_VERSION,
  calculateWorkload,
  workloadNumbers,
} from "../src/shared/workload.ts";
import { RATE_LIMITS, rateLimitKey, rateWindowStart } from "../src/shared/rate.ts";
import { reminderWindow } from "../src/shared/reminders.ts";
import { clientKey, constantTimeEqual, randomBookingId, randomToken, sha256Hex } from "../src/shared/tokens.ts";
import {
  addDaysToKey,
  dateKeyInTz,
  isValidDateKey,
  parseDateKey,
  zonedTimeToUtc,
} from "../src/shared/time.ts";
import { toPublicBooking } from "../src/shared/types.ts";
import {
  isValidEmail,
  normalizeEmail,
  validateBooking,
  validateContact,
  validateSlotStart,
  validateToken,
  validateUnsubscribe,
  validateWorkload,
} from "../src/shared/validation.ts";

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "X-Frame-Options": "DENY",
};

const MAX_BODY_BYTES = 32768;

function isoFromSec(sec) {
  return new Date(sec * 1000).toISOString();
}

function serializeBooking(row) {
  const pub = toPublicBooking(row);
  return {
    ...pub,
    slot_start: isoFromSec(row.slot_start),
    slot_end: isoFromSec(row.slot_end),
    created_at: isoFromSec(row.created_at),
    updated_at: isoFromSec(row.updated_at),
  };
}

function emptyState() {
  return { bookings: [], contact_messages: [], suppression: [], rate_limits: [], workload_checks: [] };
}

function loadState(dataDir) {
  fs.mkdirSync(dataDir, { recursive: true });
  const file = path.join(dataDir, "mock.json");
  if (fs.existsSync(file)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
      return { ...emptyState(), ...parsed };
    } catch {
      return emptyState();
    }
  }
  return emptyState();
}

function saveState(dataDir, state) {
  const file = path.join(dataDir, "mock.json");
  fs.writeFileSync(file, JSON.stringify(state, null, 2));
}

function makeBoundary() {
  return `fp-${randomToken(12)}`;
}

function encodeQuotedPrintableLoose(text) {
  // 8bit text is fine for local .eml inspection. Keep line endings CRLF-safe.
  return text.replace(/\r?\n/g, "\r\n");
}

function buildEml(msg) {
  const boundary = makeBoundary();
  const headerLines = Object.entries(msg.headers ?? {}).map(([key, value]) => `${key}: ${value}`);
  const lines = [
    `From: ${msg.from}`,
    `To: ${msg.to}`,
    `Reply-To: ${msg.replyTo}`,
    `Subject: ${msg.subject}`,
    `Date: ${new Date().toUTCString()}`,
    ...headerLines,
    "MIME-Version: 1.0",
    "Content-Type: multipart/mixed; boundary=\"" + boundary + "\"",
    "",
    `--${boundary}`,
    "Content-Type: text/plain; charset=UTF-8",
  ];
  const textBody = msg.text.replace(/\r?\n/g, "\r\n");
  const htmlBody = msg.html.replace(/\r?\n/g, "\r\n");
  let out = lines.join("\r\n") + "\r\n\r\n" + textBody + "\r\n\r\n";
  out += `--${boundary}\r\nContent-Type: text/html; charset=UTF-8\r\n\r\n${htmlBody}\r\n\r\n`;
  for (const attachment of msg.attachments ?? []) {
    const b64 = Buffer.from(attachment.content, "utf8").toString("base64").replace(/(.{76})/g, "$1\r\n");
    out += `--${boundary}\r\nContent-Type: ${attachment.contentType}\r\nContent-Disposition: attachment; filename="${attachment.filename}"\r\nContent-Transfer-Encoding: base64\r\n\r\n${b64}\r\n\r\n`;
  }
  out += `--${boundary}--\r\n`;
  return out;
}

export async function startMockServer(options = {}) {
  const dataDir = path.resolve(options.dataDir || process.env.MOCK_DATA_DIR || ".data");
  const outboxDir = path.join(dataDir, "outbox");
  fs.mkdirSync(outboxDir, { recursive: true });
  const state = loadState(dataDir);
  const now = options.now || (() => Date.now());
  const ipSalt = options.ipSalt || process.env.MOCK_IP_SALT || "flowpoint-mock-ip-salt";
  const siteUrl = (options.siteUrl || SITE_URL).replace(/\/$/, "");
  let emailCounter = 0;

  function writeEmail(msg) {
    emailCounter += 1;
    const file = `${Date.now()}-${String(emailCounter).padStart(3, "0")}-${msg.subject
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40)}.eml`;
    fs.writeFileSync(path.join(outboxDir, file), buildEml(msg));
    console.log(`[outbox] to=${msg.to} subject=${msg.subject}`);
    return file;
  }

  function json(res, status, data) {
    const body = JSON.stringify(data);
    res.writeHead(status, {
      ...SECURITY_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "Content-Length": Buffer.byteLength(body),
    });
    res.end(body);
  }

  function text(res, status, contentType, body) {
    res.writeHead(status, {
      ...SECURITY_HEADERS,
      "Content-Type": contentType,
      "Cache-Control": "no-store",
      "Content-Length": Buffer.byteLength(body),
    });
    res.end(body);
  }

  async function readBody(req) {
    let total = 0;
    const chunks = [];
    for await (const chunk of req) {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) return null;
      chunks.push(chunk);
    }
    return Buffer.concat(chunks).toString("utf8");
  }

  async function readJson(req) {
    const contentType = String(req.headers["content-type"] || "").toLowerCase();
    if (!contentType.startsWith("application/json")) return null;
    let total = 0;
    const chunks = [];
    for await (const chunk of req) {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) return null;
      chunks.push(chunk);
    }
    try {
      const parsed = JSON.parse(Buffer.concat(chunks).toString("utf8"));
      if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  function clientIp(req) {
    const fwd = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
    return fwd || req.socket.remoteAddress || "unknown";
  }

  async function allowRate(action, ip, nowMs) {
    const key = rateLimitKey(action, await clientKey(ip, ipSalt));
    const windowStart = rateWindowStart(nowMs);
    const limit = RATE_LIMITS[action];
    const row = state.rate_limits.find((r) => r.key === key && r.window_start === windowStart);
    if (row) {
      if (row.count >= limit) return false;
      row.count += 1;
    } else {
      state.rate_limits.push({ key, window_start: windowStart, count: 1 });
    }
    saveState(dataDir, state);
    return true;
  }

  function findByToken(token) {
    const hashPromise = sha256Hex(token);
    return hashPromise.then((hash) => {
      const row = state.bookings.find((b) => constantTimeEqual(b.manage_token_hash, hash));
      return row || null;
    });
  }

  function isSlotTaken(slotStart, excludeId) {
    return state.bookings.some((b) => b.status === "confirmed" && b.slot_start === slotStart && b.id !== excludeId);
  }

  function config() {
    return {
      ...DEFAULT_BOOKING_CONFIG,
      ownerTimezone: options.ownerTimezone || BOOKING.ownerTimezone,
    };
  }

  function sendReminders(nowMs) {
    const { fromSec, toSec } = reminderWindow(nowMs);
    const sent = [];
    for (const row of state.bookings) {
      if (row.status !== "confirmed" || row.reminder_sent !== 0) continue;
      if (row.slot_start < fromSec || row.slot_start >= toSec) continue;
      const suppressed = state.suppression.some((s) => s.email === row.email.toLowerCase());
      if (!suppressed) {
        // Local reminder links use a placeholder because raw manage tokens are stored hashed.
        const msg = bookingReminder(row, `${siteUrl}/book/manage/`);
        writeEmail(msg);
        sent.push(row.id);
      }
      row.reminder_sent = 1;
      saveState(dataDir, state);
    }
    return sent;
  }

  async function handle(req, res) {
    const url = new URL(req.url || "/", "http://localhost");
    const pathname = url.pathname.replace(/\/+$/, "") || "/";
    const method = (req.method || "GET").toUpperCase();

    if (method === "POST") {
      const origin = req.headers.origin;
      const fetchSite = req.headers["sec-fetch-site"];
      if (origin && fetchSite !== "same-origin") {
        let ok = false;
        try {
          const u = new URL(origin);
          ok = u.hostname === "localhost" || u.hostname === "127.0.0.1" || u.host === req.headers.host;
        } catch {
          ok = false;
        }
        if (!ok) return json(res, 403, { error: "forbidden" });
      }
    }

    if (pathname === "/__dev/outbox" && method === "GET") {
      const files = fs
        .readdirSync(outboxDir)
        .filter((f) => f.endsWith(".eml"))
        .sort()
        .reverse();
      const rows = files
        .map((f) => {
          const raw = fs.readFileSync(path.join(outboxDir, f), "utf8");
          const subject = /^Subject: (.*)$/m.exec(raw)?.[1] ?? "";
          const to = /^To: (.*)$/m.exec(raw)?.[1] ?? "";
          return `<li><a href="/__dev/outbox/${encodeURIComponent(f)}">${escapeHtml(subject)}</a> — to ${escapeHtml(to)} — ${escapeHtml(f)}</li>`;
        })
        .join("\n");
      return text(
        res,
        200,
        "text/html; charset=utf-8",
        `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Dev outbox</title></head><body><h1>Dev outbox</h1><p>Local only. Emails written by the mock API.</p><ul>${rows || "<li>No emails yet.</li>"}</ul></body></html>`,
      );
    }
    if (pathname.startsWith("/__dev/outbox/") && method === "GET") {
      const file = decodeURIComponent(pathname.slice("/__dev/outbox/".length));
      if (!/^[A-Za-z0-9._-]+\.eml$/.test(file) || !fs.existsSync(path.join(outboxDir, file))) {
        return text(res, 404, "text/plain; charset=utf-8", "Not found");
      }
      return text(res, 200, "text/plain; charset=utf-8", fs.readFileSync(path.join(outboxDir, file), "utf8"));
    }

    const nowMs = now();

    // RFC 8058 one-click unsubscribe: mail providers POST List-Unsubscribe=One-Click to
    // /unsubscribe/?email=... with no Origin header. Mirrors the Worker.
    if (pathname === "/unsubscribe" && method === "POST") {
      const email = normalizeEmail(url.searchParams.get("email"));
      if (!isValidEmail(email)) return text(res, 400, "text/plain; charset=utf-8", "Invalid request");
      let body = "";
      try {
        for await (const chunk of req) {
          body += chunk.toString("utf8");
          if (body.length > 1024) break;
        }
      } catch {
        body = "";
      }
      if (body.length > 1024 || !/List-Unsubscribe=One-Click/i.test(body)) {
        return text(res, 400, "text/plain; charset=utf-8", "Invalid request");
      }
      if (!state.suppression.some((s) => s.email === email)) {
        state.suppression.push({ email, created_at: Math.floor(nowMs / 1000), source: "unsubscribe" });
        saveState(dataDir, state);
      }
      return text(res, 200, "text/plain; charset=utf-8", "");
    }

    if (!pathname.startsWith("/api/")) {
      return json(res, 404, { error: "not_found" });
    }

    const ip = clientIp(req);

    if (pathname === "/api/availability" && method === "GET") {
      const cfg = config();
      let from = url.searchParams.get("from") || "";
      let to = url.searchParams.get("to") || "";
      if (!from) from = dateKeyInTz(nowMs, cfg.ownerTimezone);
      if (!to) to = addDaysToKey(from, 6);
      if (!isValidDateKey(from) || !isValidDateKey(to)) return json(res, 400, { error: "invalid_range" });
      if (from > to || addDaysToKey(from, 31) < to) return json(res, 400, { error: "invalid_range" });
      const fromParts = parseDateKey(from);
      const toNext = parseDateKey(addDaysToKey(to, 1));
      const fromSec = Math.floor(zonedTimeToUtc(fromParts.year, fromParts.month, fromParts.day, 0, 0, cfg.ownerTimezone) / 1000);
      const toSec = Math.floor(zonedTimeToUtc(toNext.year, toNext.month, toNext.day, 0, 0, cfg.ownerTimezone) / 1000);
      const booked = state.bookings
        .filter((b) => b.status === "confirmed" && b.slot_start >= fromSec && b.slot_start < toSec)
        .map((b) => b.slot_start);
      const slots = generateSlots({ from, to, now: nowMs, bookedStarts: booked, config: cfg });
      return json(res, 200, {
        slots: slots.map((s) => isoFromSec(s)),
        timezone: cfg.ownerTimezone,
      });
    }

    if (pathname === "/api/book" && method === "POST") {
      if (!(await allowRate("booking", ip, nowMs))) return json(res, 429, { error: "rate_limited" });
      const raw = await readJson(req);
      if (!raw) return json(res, 400, { error: "invalid_request" });
      const parsed = validateBooking(raw, nowMs);
      if (!parsed.ok) {
        if (parsed.bot) return json(res, 400, { error: "invalid_request" });
        return json(res, 400, { error: "validation", fields: parsed.errors });
      }
      const input = parsed.value;
      const cfg = config();
      if (!isSlotBookable(input.slot_start, nowMs, cfg)) return json(res, 409, { error: "slot_unavailable" });
      if (isSlotTaken(input.slot_start)) return json(res, 409, { error: "slot_taken" });

      const id = randomBookingId();
      const token = randomToken(32);
      const hash = await sha256Hex(token);
      const nowSec = Math.floor(nowMs / 1000);
      // No await between the collision check above and the insert below: atomic in single-threaded Node.
      if (isSlotTaken(input.slot_start)) return json(res, 409, { error: "slot_taken" });
      const row = {
        id,
        slot_start: input.slot_start,
        slot_end: input.slot_start + cfg.slotMinutes * 60,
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
      state.bookings.push(row);
      saveState(dataDir, state);

      const manageUrl = `${siteUrl}/book/manage/?token=${encodeURIComponent(token)}`;
      writeEmail(bookingConfirmation(row, manageUrl));
      writeEmail(ownerBookingNotification(row, manageUrl, cfg.ownerTimezone));
      return json(res, 200, { id, slot_start: isoFromSec(row.slot_start), manage_url: manageUrl });
    }

    if (pathname === "/api/booking" && method === "GET") {
      const token = validateToken(url.searchParams.get("token"));
      if (!token) return json(res, 404, { error: "invalid_token" });
      const row = await findByToken(token);
      if (!row) return json(res, 404, { error: "invalid_token" });
      return json(res, 200, { booking: serializeBooking(row) });
    }

    if (pathname === "/api/booking/cancel" && method === "POST") {
      const raw = await readJson(req);
      if (!raw) return json(res, 400, { error: "invalid_request" });
      const token = validateToken(raw.token);
      if (!token) return json(res, 404, { error: "invalid_token" });
      const row = await findByToken(token);
      if (!row) return json(res, 404, { error: "invalid_token" });
      if (row.status === "cancelled") return json(res, 200, { ok: true, status: "cancelled" });
      row.status = "cancelled";
      row.ics_sequence += 1;
      row.updated_at = Math.floor(nowMs / 1000);
      saveState(dataDir, state);
      writeEmail(bookingCancellation(row, `${siteUrl}/book/manage/?token=${encodeURIComponent(token)}`));
      return json(res, 200, { ok: true, status: "cancelled" });
    }

    if (pathname === "/api/booking/reschedule" && method === "POST") {
      if (!(await allowRate("booking", ip, nowMs))) return json(res, 429, { error: "rate_limited" });
      const raw = await readJson(req);
      if (!raw) return json(res, 400, { error: "invalid_request" });
      const token = validateToken(raw.token);
      if (!token) return json(res, 404, { error: "invalid_token" });
      const newStart = validateSlotStart(raw.slot_start);
      if (newStart === null) return json(res, 400, { error: "validation", fields: { slot_start: "invalid" } });
      const row = await findByToken(token);
      if (!row || row.status !== "confirmed") return json(res, 404, { error: "invalid_token" });
      const cfg = config();
      if (newStart === row.slot_start) return json(res, 409, { error: "slot_unavailable" });
      if (!isSlotBookable(newStart, nowMs, cfg)) return json(res, 409, { error: "slot_unavailable" });

      const newId = randomBookingId();
      const newToken = randomToken(32);
      const newHash = await sha256Hex(newToken);
      const nowSec = Math.floor(nowMs / 1000);
      // Atomic from here: no await between the collision check and the state mutation.
      if (isSlotTaken(newStart)) return json(res, 409, { error: "slot_taken" });
      const newRow = {
        ...row,
        id: newId,
        slot_start: newStart,
        slot_end: newStart + cfg.slotMinutes * 60,
        status: "confirmed",
        manage_token_hash: newHash,
        ics_sequence: 0,
        reminder_sent: 0,
        created_at: nowSec,
        updated_at: nowSec,
      };
      row.status = "cancelled";
      row.ics_sequence += 1;
      row.updated_at = nowSec;
      state.bookings.push(newRow);
      saveState(dataDir, state);

      const manageUrl = `${siteUrl}/book/manage/?token=${encodeURIComponent(newToken)}`;
      writeEmail(bookingReschedule(newRow, manageUrl));
      writeEmail(ownerBookingNotification(newRow, manageUrl, cfg.ownerTimezone));
      return json(res, 200, {
        ok: true,
        id: newId,
        slot_start: isoFromSec(newRow.slot_start),
        manage_url: manageUrl,
      });
    }

    if (pathname === "/api/contact" && method === "POST") {
      if (!(await allowRate("contact", ip, nowMs))) return json(res, 429, { error: "rate_limited" });
      const raw = await readJson(req);
      if (!raw) return json(res, 400, { error: "invalid_request" });
      const parsed = validateContact(raw, nowMs);
      if (!parsed.ok) {
        if (parsed.bot) return json(res, 400, { error: "invalid_request" });
        return json(res, 400, { error: "validation", fields: parsed.errors });
      }
      const input = parsed.value;
      state.contact_messages.push({
        id: randomBookingId(),
        ...input,
        created_at: Math.floor(nowMs / 1000),
      });
      saveState(dataDir, state);
      writeEmail(contactAutoReply(input));
      writeEmail(contactOwnerNotification(input));
      return json(res, 200, { ok: true });
    }

    if (pathname === "/api/unsubscribe" && method === "POST") {
      if (!(await allowRate("unsubscribe", ip, nowMs))) return json(res, 429, { error: "rate_limited" });
      const raw = await readJson(req);
      if (!raw) return json(res, 400, { error: "invalid_request" });
      const parsed = validateUnsubscribe(raw, nowMs);
      if (!parsed.ok) {
        if (parsed.bot) return json(res, 400, { error: "invalid_request" });
        return json(res, 400, { error: "validation", fields: parsed.errors });
      }
      const email = parsed.value.email;
      if (!state.suppression.some((s) => s.email === email)) {
        state.suppression.push({ email, created_at: Math.floor(nowMs / 1000), source: "unsubscribe" });
        saveState(dataDir, state);
      }
      return json(res, 200, { ok: true });
    }

    if (pathname === "/api/workload" && method === "POST") {
      if (!(await allowRate("workload", ip, nowMs))) return json(res, 429, { error: "rate_limited" });
      const ctype = String(req.headers["content-type"] || "").toLowerCase();
      const noJs = ctype.startsWith("application/x-www-form-urlencoded");
      let raw = null;
      if (noJs) {
        const body = await readBody(req);
        if (body && body.length <= 8192) {
          const p = new URLSearchParams(body);
          raw = {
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
      } else {
        raw = await readJson(req);
      }
      if (!raw) return json(res, 400, { error: "invalid_request" });
      const parsed = validateWorkload(raw, nowMs);
      if (!parsed.ok) {
        if (parsed.bot) return json(res, 400, { error: "invalid_request" });
        return json(res, 400, { error: "validation", fields: parsed.errors });
      }
      const input = parsed.value;
      const result = calculateWorkload(input.answers, input.rate);
      const numbers = workloadNumbers(result, input.rate);
      const id = randomBookingId();
      const nowSec = Math.floor(nowMs / 1000);
      const row = {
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
      state.workload_checks.push(row);
      saveState(dataDir, state);
      const suppressed = state.suppression.some((s) => s.email === input.email);
      writeEmail(workloadResultEmail({ email: input.email, answers: input.answers, rate: input.rate, result }));
      writeEmail(
        workloadOwnerNotification({ id, input, result, numbers, consentAt: nowSec, suppressed, emailed: true }),
      );
      if (noJs) {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end("<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><title>Check received: FlowPoint AI</title></head><body style=\"font-family: system-ui, sans-serif; max-width: 34rem; margin: 4rem auto; padding: 0 1rem; line-height: 1.6;\"><h1>Check received.</h1><p>Your estimate is on its way by email. If it has not arrived, write to <a href=\"mailto:info@flowpoint.sbs\">info@flowpoint.sbs</a>.</p><p><a href=\"/\">FlowPoint AI home</a></p></body></html>");
        return;
      }
      return json(res, 200, { ok: true, emailed: true, result: numbers });
    }

    return json(res, 404, { error: "not_found" });
  }

  const server = http.createServer((req, res) => {
    handle(req, res).catch((err) => {
      console.error("Mock API error:", err instanceof Error ? err.message : "unknown");
      if (!res.headersSent) json(res, 500, { error: "server_error" });
      else res.end();
    });
  });

  const listenPort = options.port ?? (Number(process.env.MOCK_API_PORT) || 8787);
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(listenPort, "127.0.0.1", resolve);
  });
  const port = server.address().port;

  return {
    server,
    port,
    url: `http://127.0.0.1:${port}`,
    dataDir,
    outboxDir,
    state,
    sendReminders,
    close: () =>
      new Promise((resolve) => {
        server.closeAllConnections?.();
        server.close(() => resolve());
      }),
  };
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  startMockServer()
    .then(({ port }) => {
      console.log(`Mock API listening on http://127.0.0.1:${port}`);
      console.log(`Dev outbox: http://127.0.0.1:${port}/__dev/outbox`);
    })
    .catch((err) => {
      console.error("Failed to start mock API:", err);
      process.exit(1);
    });
}

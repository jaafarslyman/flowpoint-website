import { AGENCY_SIZES, AMS_OPTIONS } from "../content/site.ts";
import type { BookingInput, ContactInput } from "./types.ts";
import { isValidTimeZone } from "./time.ts";
import {
  US_STATE_CODES,
  WORKLOAD_AGENCY_SIZES,
  WORKLOAD_HANDLER,
  WORKLOAD_LEAD_TOKEN_RE,
  WORKLOAD_MINUTES,
  WORKLOAD_RATE_DEFAULT,
  WORKLOAD_RATE_MAX,
  WORKLOAD_RATE_MIN,
  WORKLOAD_REDO,
  WORKLOAD_REQUESTS,
  WORKLOAD_SYSTEM,
  isValidOptionKey,
  type WorkloadAnswers,
  type WorkloadInput,
} from "./workload.ts";

export const LIMITS = {
  name: 120,
  email: 254,
  agency: 160,
  note: 2000,
  message: 5000,
  minElapsedMs: 1500,
  maxElapsedMs: 24 * 3600 * 1000,
} as const;

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; errors: Record<string, string>; bot?: boolean };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(value: string): boolean {
  if (typeof value !== "string") return false;
  const email = value.trim();
  if (email.length === 0 || email.length > LIMITS.email) return false;
  if (/\s/.test(email)) return false;
  return EMAIL_RE.test(email);
}

/** Remove control characters and normalize spacing. Optionally keep newlines (textarea fields). */
export function cleanText(value: unknown, multiline = false): string {
  if (typeof value !== "string") return "";
  let out = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
  if (multiline) {
    out = out.replace(/\r\n?/g, "\n").replace(/[ \t]+\n/g, "\n").trim();
  } else {
    out = out.replace(/[\r\n\t]+/g, " ").replace(/ {2,}/g, " ").trim();
  }
  return out;
}

export function normalizeEmail(value: unknown): string {
  return cleanText(value).toLowerCase();
}

export function isBotSubmission(raw: Record<string, unknown>, nowMs: number): boolean {
  const honeypot = typeof raw.website === "string" ? raw.website.trim() : "";
  if (honeypot.length > 0) return true;
  const startedAt = Number(raw.startedAt);
  if (!Number.isFinite(startedAt) || startedAt <= 0) return true;
  const elapsed = nowMs - startedAt;
  if (elapsed < LIMITS.minElapsedMs) return true;
  if (elapsed > LIMITS.maxElapsedMs) return true;
  return false;
}

function asRecord(raw: unknown): Record<string, unknown> {
  return typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
}

export function validateBooking(raw: unknown, nowMs: number): ValidationResult<BookingInput> {
  const data = asRecord(raw);
  if (isBotSubmission(data, nowMs)) {
    return { ok: false, bot: true, errors: { form: "invalid_request" } };
  }
  const errors: Record<string, string> = {};
  const name = cleanText(data.name);
  const email = normalizeEmail(data.email);
  const agency = cleanText(data.agency);
  const agencySize = cleanText(data.agency_size);
  const ams = cleanText(data.ams);
  const note = cleanText(data.note, true);
  const rawTz = cleanText(data.visitor_tz);
  const visitorTz = rawTz && isValidTimeZone(rawTz) ? rawTz : "UTC";
  const slotStart = Number(data.slot_start);
  const consent = data.consent === true;

  if (!name) errors.name = "required";
  else if (name.length > LIMITS.name) errors.name = "too_long";

  if (!email) errors.email = "required";
  else if (!isValidEmail(email)) errors.email = "invalid";

  if (!agency) errors.agency = "required";
  else if (agency.length > LIMITS.agency) errors.agency = "too_long";

  if (!(AGENCY_SIZES as readonly string[]).includes(agencySize)) errors.agency_size = "invalid";
  if (!(AMS_OPTIONS as readonly string[]).includes(ams)) errors.ams = "invalid";
  if (note.length > LIMITS.note) errors.note = "too_long";
  if (!consent) errors.consent = "required";
  if (!Number.isInteger(slotStart) || slotStart <= 0) errors.slot_start = "invalid";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      slot_start: slotStart,
      name,
      email,
      agency,
      agency_size: agencySize,
      ams,
      note,
      visitor_tz: visitorTz,
      consent,
    },
  };
}

export function validateContact(raw: unknown, nowMs: number): ValidationResult<ContactInput> {
  const data = asRecord(raw);
  if (isBotSubmission(data, nowMs)) {
    return { ok: false, bot: true, errors: { form: "invalid_request" } };
  }
  const errors: Record<string, string> = {};
  const name = cleanText(data.name);
  const email = normalizeEmail(data.email);
  const agency = cleanText(data.agency);
  const message = cleanText(data.message, true);

  if (!name) errors.name = "required";
  else if (name.length > LIMITS.name) errors.name = "too_long";
  if (!email) errors.email = "required";
  else if (!isValidEmail(email)) errors.email = "invalid";
  if (agency.length > LIMITS.agency) errors.agency = "too_long";
  if (!message) errors.message = "required";
  else if (message.length > LIMITS.message) errors.message = "too_long";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { name, email, agency, message } };
}

export function validateUnsubscribe(
  raw: unknown,
  nowMs: number,
): ValidationResult<{ email: string }> {
  const data = asRecord(raw);
  if (isBotSubmission(data, nowMs)) {
    return { ok: false, bot: true, errors: { form: "invalid_request" } };
  }
  const email = normalizeEmail(data.email);
  if (!isValidEmail(email)) return { ok: false, errors: { email: "invalid" } };
  return { ok: true, value: { email } };
}

/** Read the optional ?l= lead token. Anything that does not match the format is ignored. */
export function normalizeLeadToken(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const token = value.trim();
  if (!WORKLOAD_LEAD_TOKEN_RE.test(token)) return null;
  return token;
}

export function validateWorkload(raw: unknown, nowMs: number): ValidationResult<WorkloadInput> {
  const data = asRecord(raw);
  if (isBotSubmission(data, nowMs)) {
    return { ok: false, bot: true, errors: { form: "invalid_request" } };
  }
  const errors: Record<string, string> = {};
  const email = normalizeEmail(data.email);
  if (!email) errors.email = "required";
  else if (!isValidEmail(email)) errors.email = "invalid";

  const rawAnswers = asRecord(data.answers);
  const answers: WorkloadAnswers = {
    requests: cleanText(rawAnswers.requests),
    minutes: cleanText(rawAnswers.minutes),
    redo: cleanText(rawAnswers.redo),
    handler: cleanText(rawAnswers.handler),
    system: cleanText(rawAnswers.system),
  };
  if (!isValidOptionKey(WORKLOAD_REQUESTS, answers.requests)) errors.requests = "invalid";
  if (!isValidOptionKey(WORKLOAD_MINUTES, answers.minutes)) errors.minutes = "invalid";
  if (!isValidOptionKey(WORKLOAD_REDO, answers.redo)) errors.redo = "invalid";
  if (!isValidOptionKey(WORKLOAD_HANDLER, answers.handler)) errors.handler = "invalid";
  if (!isValidOptionKey(WORKLOAD_SYSTEM, answers.system)) errors.system = "invalid";

  const agencySize = cleanText(data.agency_size);
  if (!(WORKLOAD_AGENCY_SIZES as readonly string[]).includes(agencySize)) errors.agency_size = "invalid";

  const state = cleanText(data.state).toUpperCase();
  if (!US_STATE_CODES.includes(state)) errors.state = "invalid";

  // The hourly rate defaults to $30 (the original default) and stays inside the original $15-$85 range.
  const rateValue = data.rate === undefined || data.rate === null || data.rate === "" ? WORKLOAD_RATE_DEFAULT : Number(data.rate);
  if (!Number.isFinite(rateValue) || rateValue < WORKLOAD_RATE_MIN || rateValue > WORKLOAD_RATE_MAX) {
    errors.rate = "invalid";
  }
  const rate = Math.round(rateValue);

  // Consent must be the boolean true. A missing checkbox, "yes" or 1 is rejected.
  if (data.consent !== true) errors.consent = "required";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      email,
      answers,
      agency_size: agencySize,
      state,
      rate,
      consent: true,
      lead_token: normalizeLeadToken(data.lead_token),
    },
  };
}

export function validateToken(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const token = raw.trim();
  if (token.length < 20 || token.length > 200) return null;
  if (!/^[A-Za-z0-9_-]+$/.test(token)) return null;
  return token;
}

export function validateSlotStart(value: unknown): number | null {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) return null;
  if (n > 4_000_000_000) return null; // year 2096
  return n;
}

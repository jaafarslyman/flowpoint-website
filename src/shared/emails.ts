import { CONTACT_EMAIL, FROM_ADDRESS, SITE_URL } from "../content/site.ts";
import type { BookingRow, ContactInput } from "./types.ts";
import {
  WORKLOAD_CONSENT_VERSION,
  WORKLOAD_HANDLER,
  WORKLOAD_MINUTES,
  WORKLOAD_REDO,
  WORKLOAD_REQUESTS,
  WORKLOAD_SYSTEM,
  formatCost,
  formatCount,
  formatHours,
  formulaLines,
  optionLabel,
  redoPercent,
  type WorkloadAnswers,
  type WorkloadInput,
  type WorkloadNumbers,
  type WorkloadResult,
} from "./workload.ts";
import {
  firstName,
  formatDateLong,
  formatDateShort,
  formatTime,
  formatUtc,
} from "./time.ts";
import { buildIcs, type IcsInput } from "./ics.ts";

export interface EmailAttachment {
  filename: string;
  contentType: string;
  /** Raw text content. The Worker encodes it to base64 for Resend. */
  content: string;
}

export interface EmailMessage {
  to: string;
  from: string;
  replyTo: string;
  subject: string;
  text: string;
  html: string;
  attachments?: EmailAttachment[];
  /** Extra headers such as List-Unsubscribe. Resend accepts a headers object. */
  headers?: Record<string, string>;
}

export type EmailBooking = Pick<
  BookingRow,
  | "id"
  | "slot_start"
  | "slot_end"
  | "name"
  | "email"
  | "agency"
  | "agency_size"
  | "ams"
  | "note"
  | "visitor_tz"
  | "ics_sequence"
>;

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function footerText(): string {
  return "FlowPoint AI.";
}

function htmlBody(paragraphs: string[]): string {
  const body = paragraphs
    .map((p) => {
      const safe = escapeHtml(p).replace(/\n/g, "<br>");
      return `<p style="margin:0 0 14px 0;line-height:1.55;color:#0A0B0D">${safe}</p>`;
    })
    .join("");
  const footer = `<p style="margin:24px 0 0 0;padding-top:12px;border-top:1px solid #D8D2C6;font-size:12px;line-height:1.5;color:#4A4A4A">${escapeHtml(footerText())}</p>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FlowPoint AI</title></head><body style="margin:0;padding:24px;background:#FBF9F4;font-family:Arial,Helvetica,sans-serif;font-size:15px"><div style="max-width:560px;margin:0 auto;background:#FBF9F4">${body}${footer}</div></body></html>`;
}

function message(to: string, subject: string, paragraphs: string[], attachments?: EmailAttachment[]): EmailMessage {
  const text = [...paragraphs, "", footerText()].join("\n");
  const html = htmlBody(paragraphs);
  const out: EmailMessage = {
    to,
    from: `FlowPoint <${FROM_ADDRESS}>`,
    replyTo: CONTACT_EMAIL,
    subject,
    text,
    html,
  };
  if (attachments && attachments.length > 0) out.attachments = attachments;
  return out;
}

function ownerEmail(): string {
  // Owner notifications go to the same business inbox.
  return CONTACT_EMAIL;
}

function icsAttachmentContent(ics: string): EmailAttachment {
  return {
    filename: "flowpoint-call.ics",
    contentType: "text/calendar; charset=UTF-8; method=REQUEST",
    content: ics,
  };
}

function icsCancelAttachment(ics: string): EmailAttachment {
  return {
    filename: "flowpoint-call-cancel.ics",
    contentType: "text/calendar; charset=UTF-8; method=CANCEL",
    content: ics,
  };
}

export function manageUrlFor(token: string): string {
  return `${SITE_URL}/book/manage/?token=${encodeURIComponent(token)}`;
}

export function confirmedUrlFor(token: string): string {
  return `${SITE_URL}/book/confirmed/?token=${encodeURIComponent(token)}`;
}

export function buildBookingIcs(
  booking: EmailBooking,
  manageUrl: string,
  options: { method: "REQUEST" | "CANCEL"; sequence?: number; meetingLink?: string; nowMs?: number },
): string {
  const input: IcsInput = {
    id: booking.id,
    slotStart: booking.slot_start,
    slotEnd: booking.slot_end,
    sequence: options.sequence ?? booking.ics_sequence,
    email: booking.email,
    name: booking.name,
    manageUrl,
    meetingLink: options.meetingLink,
    method: options.method,
    nowMs: options.nowMs,
  };
  return buildIcs(input, "flowpoint.sbs", CONTACT_EMAIL);
}

export function bookingConfirmation(booking: EmailBooking, manageUrl: string, meetingLink = ""): EmailMessage {
  const tz = booking.visitor_tz || "UTC";
  const date = formatDateLong(booking.slot_start * 1000, tz);
  const time = formatTime(booking.slot_start * 1000, tz);
  const ics = buildBookingIcs(booking, manageUrl, { method: "REQUEST", meetingLink });
  return message(
    booking.email,
    `Confirmed: FlowPoint call, ${date} at ${time} ${tz}`,
    [
      `Hi ${firstName(booking.name)},`,
      `Your call is booked for ${date} at ${time} ${tz}. It runs thirty minutes.`,
      "Add it to your calendar: the invite is attached.",
      `Change or cancel: ${manageUrl}`,
      `Before the call, the free Certificate Workload Check takes a few minutes: ${SITE_URL}/workload-check/`,
      "Jaafar",
      "FlowPoint AI",
    ],
    [icsAttachmentContent(ics)],
  );
}

export function ownerBookingNotification(
  booking: EmailBooking,
  manageUrl: string,
  ownerTimezone: string,
): EmailMessage {
  const ownerDate = formatDateLong(booking.slot_start * 1000, ownerTimezone);
  const ownerTime = formatTime(booking.slot_start * 1000, ownerTimezone);
  const lines = [
    `Name: ${booking.name}`,
    `Email: ${booking.email}`,
    `Agency: ${booking.agency}`,
    `Agency size: ${booking.agency_size}`,
    `Agency management system: ${booking.ams}`,
    `Biggest headache: ${booking.note || "(not given)"}`,
    `Slot (owner time, ${ownerTimezone}): ${ownerDate} at ${ownerTime}`,
    `Slot (UTC): ${formatUtc(booking.slot_start * 1000)}`,
    `Manage link: ${manageUrl}`,
    `Booking id: ${booking.id}`,
  ];
  return message(
    ownerEmail(),
    `New booking: ${booking.name}, ${booking.agency}, ${formatDateShort(booking.slot_start * 1000, ownerTimezone)} ${ownerTime}`,
    lines,
  );
}

export function bookingReminder(booking: EmailBooking, manageUrl: string): EmailMessage {
  const tz = booking.visitor_tz || "UTC";
  const date = formatDateLong(booking.slot_start * 1000, tz);
  const time = formatTime(booking.slot_start * 1000, tz);
  return message(booking.email, `Tomorrow: FlowPoint call at ${time} ${tz}`, [
    `Hi ${firstName(booking.name)},`,
    `A reminder that we're talking tomorrow at ${time} ${tz} (${date}).`,
    `Change or cancel: ${manageUrl}`,
    "Jaafar",
  ]);
}

export function bookingCancellation(booking: EmailBooking, manageUrl: string, meetingLink = ""): EmailMessage {
  const tz = booking.visitor_tz || "UTC";
  const date = formatDateLong(booking.slot_start * 1000, tz);
  const time = formatTime(booking.slot_start * 1000, tz);
  const ics = buildBookingIcs(booking, manageUrl, {
    method: "CANCEL",
    sequence: booking.ics_sequence,
    meetingLink,
  });
  return message(
    booking.email,
    `Cancelled: FlowPoint call, ${date}`,
    [
      `Hi ${firstName(booking.name)},`,
      `Your call on ${date} at ${time} ${tz} is cancelled.`,
      `Book again any time: ${SITE_URL}/book/`,
      "Jaafar",
    ],
    [icsCancelAttachment(ics)],
  );
}

export function bookingReschedule(
  booking: EmailBooking,
  manageUrl: string,
  meetingLink = "",
): EmailMessage {
  const tz = booking.visitor_tz || "UTC";
  const date = formatDateLong(booking.slot_start * 1000, tz);
  const time = formatTime(booking.slot_start * 1000, tz);
  const ics = buildBookingIcs(booking, manageUrl, { method: "REQUEST", meetingLink });
  return message(
    booking.email,
    `Moved: FlowPoint call, now ${date} at ${time} ${tz}`,
    [
      `Hi ${firstName(booking.name)},`,
      `Your call is now ${date} at ${time} ${tz}. The new invite is attached.`,
      `Change or cancel: ${manageUrl}`,
      "Jaafar",
    ],
    [icsAttachmentContent(ics)],
  );
}

export function contactAutoReply(contact: ContactInput): EmailMessage {
  return message(contact.email, "We got your message", [
    `Hi ${firstName(contact.name)},`,
    "Thanks for writing. A person will reply from this address. If it's urgent, say so in your reply.",
    "Jaafar",
  ]);
}

export function contactOwnerNotification(contact: ContactInput): EmailMessage {
  return message(ownerEmail(), `Contact: ${contact.name}`, [
    `Name: ${contact.name}`,
    `Email: ${contact.email}`,
    `Agency: ${contact.agency || "(not given)"}`,
    `Message:`,
    contact.message,
  ]);
}

/* ---------- Certificate Workload Check emails ---------- */

export function bookUrlFor(): string {
  return `${SITE_URL}/book/`;
}

export function privacyUrlFor(): string {
  return `${SITE_URL}/privacy/`;
}

export function workloadUrlFor(): string {
  return `${SITE_URL}/workload-check/`;
}

/** Unsubscribe page URL with the address prefilled, as used in the email body and headers. */
export function unsubscribeUrlFor(email: string): string {
  return `${SITE_URL}/unsubscribe/?email=${encodeURIComponent(email)}`;
}

function htmlLink(href: string, label: string): string {
  return `<a href="${escapeHtml(href)}" style="color:#0A0B0D">${escapeHtml(label)}</a>`;
}

function workloadHtml(blocks: string[]): string {
  const body = blocks.join("");
  const footer = `<p style="margin:24px 0 0 0;padding-top:12px;border-top:1px solid #D8D2C6;font-size:12px;line-height:1.5;color:#4A4A4A">${escapeHtml(footerText())}</p>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FlowPoint AI</title></head><body style="margin:0;padding:24px;background:#FBF9F4;font-family:Arial,Helvetica,sans-serif;font-size:15px"><div style="max-width:560px;margin:0 auto;background:#FBF9F4">${body}${footer}</div></body></html>`;
}

function wp(html: string): string {
  return `<p style="margin:0 0 14px 0;line-height:1.55;color:#0A0B0D">${html}</p>`;
}

export interface WorkloadEmailInput {
  email: string;
  answers: WorkloadAnswers;
  rate: number;
  result: WorkloadResult;
}

/**
 * The visitor's result email. Plain text plus minimal HTML, no images or tracking pixels.
 * Subject is exact. List-Unsubscribe carries the mailto address and the https unsubscribe URL;
 * List-Unsubscribe-Post enables one-click unsubscribe (RFC 8058).
 */
export function workloadResultEmail(input: WorkloadEmailInput): EmailMessage {
  const { email, answers, rate, result } = input;
  const cost = formatCost(result.cost);
  const bookUrl = bookUrlFor();
  const privacyUrl = privacyUrlFor();
  const unsubscribeUrl = unsubscribeUrlFor(email);
  const redoLabel = `${optionLabel(WORKLOAD_REDO, answers.redo)} (${redoPercent(result.redoShare)})`;
  const formula = formulaLines(result, rate);
  const summaryLines = [
    `Certificate requests per week: ${formatCount(result.requests)}`,
    `Minutes per request: ${formatCount(result.minutes)} min`,
    `Redo frequency: ${redoLabel}`,
    `Weekly hours: ${formatHours(result.weekly)}`,
    `Monthly hours: ${formatHours(result.monthly)}`,
    `Hourly rate: ${formatCost(rate)}`,
    `Estimated cost: ${cost} per month`,
  ];
  const text = [
    "Hello,",
    "",
    "Your Certificate Workload Check estimate is below.",
    "",
    ...summaryLines,
    "",
    "How the estimate is calculated:",
    ...formula,
    "",
    "This is an estimate. Your number will differ.",
    "",
    `Want to talk it through? Book a call: ${bookUrl}`,
    "",
    `Privacy policy: ${privacyUrl}`,
    `Unsubscribe: ${unsubscribeUrl}`,
    "",
    footerText(),
  ].join("\n");

  const html = workloadHtml([
    wp("Hello,"),
    wp("Your Certificate Workload Check estimate is below."),
    `<div style="margin:0 0 14px 0;padding:12px 14px;border:1px solid #D8D2C6;background:#F3EFE7;font-family:'Courier New',Courier,monospace;font-size:13px;line-height:1.6;color:#0A0B0D">${summaryLines.map((line) => escapeHtml(line)).join("<br>")}</div>`,
    wp("How the estimate is calculated:"),
    `<div style="margin:0 0 14px 0;padding:12px 14px;border:1px solid #D8D2C6;background:#FBF9F4;font-family:'Courier New',Courier,monospace;font-size:13px;line-height:1.6;color:#0A0B0D">${formula.map((line) => escapeHtml(line)).join("<br>")}</div>`,
    wp(escapeHtml("This is an estimate. Your number will differ.")),
    wp(`${escapeHtml("Want to talk it through?")} ${htmlLink(bookUrl, "Book a call")}`),
    wp(`${htmlLink(privacyUrl, "Privacy policy")} &middot; ${htmlLink(unsubscribeUrl, "Unsubscribe")}`),
  ]);

  return {
    to: email,
    from: `FlowPoint <${FROM_ADDRESS}>`,
    replyTo: CONTACT_EMAIL,
    subject: "Your Certificate Workload Check",
    text,
    html,
    headers: {
      "List-Unsubscribe": `<mailto:${CONTACT_EMAIL}>, <${unsubscribeUrl}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  };
}

export interface WorkloadOwnerInput {
  id: string;
  input: WorkloadInput;
  result: WorkloadResult;
  numbers: WorkloadNumbers;
  consentAt: number;
  suppressed: boolean;
  emailed: boolean;
}

/** Internal notification to info@flowpoint.sbs with every field and the lead token. */
export function workloadOwnerNotification(data: WorkloadOwnerInput): EmailMessage {
  const { input, result, numbers } = data;
  const answers = input.answers;
  const lines = [
    `Check id: ${data.id}`,
    `Email: ${input.email}`,
    `Agency size: ${input.agency_size}`,
    `State: ${input.state}`,
    `Requests per week: ${optionLabel(WORKLOAD_REQUESTS, answers.requests)} (assumed ${formatCount(result.requests)})`,
    `Minutes each: ${optionLabel(WORKLOAD_MINUTES, answers.minutes)} (assumed ${formatCount(result.minutes)})`,
    `Redo frequency: ${optionLabel(WORKLOAD_REDO, answers.redo)} (${redoPercent(result.redoShare)})`,
    `Who handles them: ${optionLabel(WORKLOAD_HANDLER, answers.handler)}`,
    `Agency management system: ${optionLabel(WORKLOAD_SYSTEM, answers.system)}`,
    `Hourly rate: ${formatCost(input.rate)}`,
    `Weekly hours: ${formatHours(result.weekly)} (base ${numbers.baseWeeklyHours}, redos ${numbers.redoWeeklyHours})`,
    `Monthly hours: ${formatHours(result.monthly)}`,
    `Monthly cost: ${formatCost(result.cost)}`,
    `Consent: ${data.input.consent ? "yes" : "no"} (${WORKLOAD_CONSENT_VERSION}, ${new Date(data.consentAt * 1000).toISOString()})`,
    `Lead token: ${input.lead_token || "(none)"}`,
    `Suppressed address: ${data.suppressed ? "yes" : "no"}`,
    `Result email sent: ${data.emailed ? "yes" : "no"}`,
  ];
  const text = [...lines, "", footerText()].join("\n");
  const html = workloadHtml([
    `<div style="margin:0 0 14px 0;padding:12px 14px;border:1px solid #D8D2C6;background:#FBF9F4;font-family:'Courier New',Courier,monospace;font-size:13px;line-height:1.6;color:#0A0B0D">${lines.map((line) => escapeHtml(line)).join("<br>")}</div>`,
  ]);
  return {
    to: ownerEmail(),
    from: `FlowPoint <${FROM_ADDRESS}>`,
    replyTo: CONTACT_EMAIL,
    subject: `New workload check: ${input.email}`,
    text,
    html,
  };
}


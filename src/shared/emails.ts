import { CONTACT_EMAIL, FROM_ADDRESS, POSTAL_ADDRESS, SITE_URL, TOOL_URL } from "../content/site.ts";
import type { BookingRow, ContactInput } from "./types.ts";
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
  return `FlowPoint AI, ${POSTAL_ADDRESS}.`;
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
      `Before the call, the free Certificate Workload Check is worth six taps: ${TOOL_URL}`,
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

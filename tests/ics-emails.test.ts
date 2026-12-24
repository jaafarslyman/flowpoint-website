import { test } from "node:test";
import assert from "node:assert/strict";
import { buildIcs, escapeIcsText, foldIcsLine, formatIcsDate } from "../src/shared/ics.ts";
import {
  bookingCancellation,
  bookingConfirmation,
  bookingReminder,
  bookingReschedule,
  contactAutoReply,
  contactOwnerNotification,
  manageUrlFor,
  ownerBookingNotification,
  type EmailBooking,
} from "../src/shared/emails.ts";
import { CONTACT_EMAIL, TOOL_URL } from "../src/content/site.ts";

const booking: EmailBooking = {
  id: "bkg_TEST123",
  slot_start: Math.floor(Date.UTC(2026, 2, 9, 14, 0, 0) / 1000), // Mon Mar 9 2026 10:00 EDT
  slot_end: Math.floor(Date.UTC(2026, 2, 9, 14, 30, 0) / 1000),
  name: "Dana Reed",
  email: "dana@example.com",
  agency: "Reed Risk",
  agency_size: "5 to 10",
  ams: "HawkSoft",
  note: "Certificates pile up on Fridays.",
  visitor_tz: "America/New_York",
  ics_sequence: 0,
};
const manageUrl = manageUrlFor("token_abc1234567890");
const NOW = Date.UTC(2026, 2, 6, 12, 0, 0);

test("ICS date formatting is UTC compact", () => {
  assert.equal(formatIcsDate(booking.slot_start), "20260309T140000Z");
  assert.equal(formatIcsDate(booking.slot_end), "20260309T143000Z");
});

test("ICS text escaping", () => {
  assert.equal(escapeIcsText("a;b,c\\d\ne"), "a\\;b\\,c\\\\d\\ne");
});

test("ICS line folding keeps lines within 75 octets", () => {
  const long = `DESCRIPTION:${"x".repeat(200)}`;
  const folded = foldIcsLine(long);
  const lines = folded.split("\r\n");
  assert.ok(lines.length > 1);
  const enc = new TextEncoder();
  for (const line of lines) assert.ok(enc.encode(line).length <= 75, `line too long: ${line.length}`);
  assert.equal(folded.replace(/\r\n /g, ""), long);
});

test("REQUEST ICS matches the contract", () => {
  const ics = buildIcs(
    {
      id: booking.id,
      slotStart: booking.slot_start,
      slotEnd: booking.slot_end,
      sequence: 0,
      email: booking.email,
      name: booking.name,
      manageUrl,
      meetingLink: "https://meet.example.com/room",
      method: "REQUEST",
      nowMs: NOW,
    },
    "flowpoint.sbs",
    CONTACT_EMAIL,
  );
  const lines = ics.split("\r\n");
  assert.ok(ics.endsWith("\r\n"));
  // No bare LF
  assert.equal(/[^\r]\n/.test(ics), false);
  assert.ok(lines.includes("BEGIN:VCALENDAR"));
  assert.ok(lines.includes("VERSION:2.0"));
  assert.ok(lines.includes("METHOD:REQUEST"));
  assert.ok(lines.includes("UID:bkg_TEST123@flowpoint.sbs"));
  assert.ok(lines.includes("DTSTAMP:20260306T120000Z"));
  assert.ok(lines.includes("DTSTART:20260309T140000Z"));
  assert.ok(lines.includes("DTEND:20260309T143000Z"));
  assert.ok(lines.includes("SEQUENCE:0"));
  assert.ok(lines.includes("STATUS:CONFIRMED"));
  assert.ok(lines.includes("SUMMARY:FlowPoint call"));
  assert.ok(lines.some((l) => l.startsWith("ORGANIZER;CN=\"FlowPoint AI\":mailto:info@flowpoint.sbs")));
  assert.ok(lines.some((l) => l.startsWith("ATTENDEE;CN=\"Dana Reed\";RSVP=FALSE:mailto:dana@example.com")));
  assert.ok(lines.some((l) => l.startsWith("LOCATION:https://meet.example.com/room")));
  const unfolded = ics.replace(/\r\n /g, "");
  assert.ok(unfolded.includes("Change or cancel:"));
  assert.ok(unfolded.includes("token_abc1234567890"));
  assert.equal(lines.at(-2), "END:VCALENDAR");
  assert.equal(lines.at(-1), "");
});

test("CANCEL ICS uses METHOD CANCEL, CANCELLED and a higher sequence", () => {
  const ics = buildIcs(
    {
      id: booking.id,
      slotStart: booking.slot_start,
      slotEnd: booking.slot_end,
      sequence: 2,
      email: booking.email,
      name: booking.name,
      manageUrl,
      meetingLink: "https://meet.example.com/room",
      method: "CANCEL",
      nowMs: NOW,
    },
    "flowpoint.sbs",
    CONTACT_EMAIL,
  );
  assert.ok(ics.includes("METHOD:CANCEL\r\n"));
  assert.ok(ics.includes("STATUS:CANCELLED\r\n"));
  assert.ok(ics.includes("SEQUENCE:2\r\n"));
  assert.equal(ics.includes("LOCATION:"), false);
  assert.equal(ics.includes("\r\n \r\n"), false);
});

test("ICS content lines stay within 75 octets after folding", () => {
  const ics = buildIcs(
    {
      id: booking.id,
      slotStart: booking.slot_start,
      slotEnd: booking.slot_end,
      sequence: 0,
      email: "a-very-long-email-address-for-testing@example-company-name.example.com",
      name: "A Person With A Very Long Display Name Indeed",
      manageUrl: "https://flowpoint.sbs/book/manage/?token=" + "x".repeat(100),
      method: "REQUEST",
      nowMs: NOW,
    },
    "flowpoint.sbs",
    CONTACT_EMAIL,
  );
  const enc = new TextEncoder();
  for (const line of ics.split("\r\n")) {
    assert.ok(enc.encode(line).length <= 75, `line over 75 octets: ${line}`);
  }
});

test("booking confirmation email", () => {
  const msg = bookingConfirmation(booking, manageUrl);
  assert.equal(msg.to, "dana@example.com");
  assert.equal(msg.from, "FlowPoint <info@flowpoint.sbs>");
  assert.equal(msg.replyTo, "info@flowpoint.sbs");
  assert.equal(msg.subject, "Confirmed: FlowPoint call, Monday, March 9, 2026 at 10:00 AM America/New_York");
  assert.match(msg.text, /^Hi Dana,/);
  assert.ok(msg.text.includes("It runs thirty minutes."));
  assert.ok(msg.text.includes("Add it to your calendar: the invite is attached."));
  assert.ok(msg.text.includes(`Change or cancel: ${manageUrl}`));
  assert.ok(msg.text.includes(TOOL_URL));
  assert.ok(msg.text.includes("Jaafar"));
  assert.ok(msg.text.includes("FlowPoint AI, {{POSTAL_ADDRESS}}."));
  assert.equal(msg.attachments?.length, 1);
  assert.equal(msg.attachments?.[0].filename, "flowpoint-call.ics");
  assert.ok(msg.attachments?.[0].content.includes("METHOD:REQUEST"));
  assert.equal(msg.html.includes("<img"), false, "no tracking pixels or images");
});

test("owner notification email carries every field", () => {
  const msg = ownerBookingNotification(booking, manageUrl, "America/New_York");
  assert.equal(msg.to, "info@flowpoint.sbs");
  assert.equal(msg.subject, "New booking: Dana Reed, Reed Risk, Mar 9 10:00 AM");
  for (const needle of [
    "Name: Dana Reed",
    "Email: dana@example.com",
    "Agency: Reed Risk",
    "Agency size: 5 to 10",
    "Agency management system: HawkSoft",
    "Biggest headache: Certificates pile up on Fridays.",
    "Slot (UTC): 2026-03-09 14:00 UTC",
    `Manage link: ${manageUrl}`,
    "Booking id: bkg_TEST123",
  ]) {
    assert.ok(msg.text.includes(needle), `missing: ${needle}`);
  }
});

test("reminder, cancellation and reschedule emails", () => {
  const reminder = bookingReminder(booking, manageUrl);
  assert.equal(reminder.subject, "Tomorrow: FlowPoint call at 10:00 AM America/New_York");
  assert.ok(reminder.text.includes(`Change or cancel: ${manageUrl}`));

  const cancel = bookingCancellation({ ...booking, status: "cancelled", ics_sequence: 1 } as EmailBooking, manageUrl);
  assert.equal(cancel.subject, "Cancelled: FlowPoint call, Monday, March 9, 2026");
  assert.ok(cancel.text.includes("Book again any time: https://flowpoint.sbs/book/"));
  assert.ok(cancel.attachments?.[0].content.includes("METHOD:CANCEL"));

  const moved = bookingReschedule(booking, manageUrl);
  assert.equal(moved.subject, "Moved: FlowPoint call, now Monday, March 9, 2026 at 10:00 AM America/New_York");
  assert.ok(moved.text.includes("The new invite is attached."));
  assert.ok(moved.attachments?.[0].content.includes("METHOD:REQUEST"));
});

test("contact form emails", () => {
  const contact = { name: "Sam Lee", email: "sam@example.com", agency: "Lee & Co", message: "Hello <script>alert(1)</script>" };
  const auto = contactAutoReply(contact);
  assert.equal(auto.to, "sam@example.com");
  assert.equal(auto.subject, "We got your message");
  assert.ok(auto.text.startsWith("Hi Sam,"));
  assert.equal(auto.html.includes("<script>"), false, "HTML must be escaped");
  const owner = contactOwnerNotification(contact);
  assert.equal(owner.to, "info@flowpoint.sbs");
  assert.equal(owner.subject, "Contact: Sam Lee");
  assert.ok(owner.html.includes("&lt;script&gt;"));
  assert.ok(owner.text.includes("Agency: Lee & Co"));
});

test("every sender and reply address in templates is the single business address", () => {
  const msgs = [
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
    // Any FlowPoint address in the body must be the single business inbox.
    for (const match of msg.text.matchAll(/[A-Za-z0-9._%+-]+@flowpoint\.sbs/gi)) {
      assert.equal(match[0].toLowerCase(), CONTACT_EMAIL, `unexpected FlowPoint address: ${match[0]}`);
    }
  }
  assert.equal(contactOwnerNotification({ name: "A", email: "a@example.com", agency: "", message: "Hi" }).to, CONTACT_EMAIL);
  assert.equal(ownerBookingNotification(booking, manageUrl, "America/New_York").to, CONTACT_EMAIL);
});

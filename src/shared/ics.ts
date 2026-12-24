// RFC 5545 calendar invites. Pure string builder, shared by Worker, mock API and browser.

export interface IcsInput {
  id: string;
  slotStart: number; // epoch seconds, UTC
  slotEnd: number; // epoch seconds, UTC
  sequence: number;
  email: string;
  name: string;
  manageUrl: string;
  meetingLink?: string;
  method: "REQUEST" | "CANCEL";
  nowMs?: number;
}

export function formatIcsDate(epochSeconds: number): string {
  const d = new Date(epochSeconds * 1000);
  const y = d.getUTCFullYear();
  const mo = String(d.getUTCMonth() + 1).padStart(2, "0");
  const da = String(d.getUTCDate()).padStart(2, "0");
  const h = String(d.getUTCHours()).padStart(2, "0");
  const mi = String(d.getUTCMinutes()).padStart(2, "0");
  const s = String(d.getUTCSeconds()).padStart(2, "0");
  return `${y}${mo}${da}T${h}${mi}${s}Z`;
}

export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n");
}

/** Fold a content line at 75 octets (UTF-8) using CRLF + single space. */
export function foldIcsLine(line: string): string {
  const encoder = new TextEncoder();
  const bytes = encoder.encode(line);
  if (bytes.length <= 75) return line;
  const out: string[] = [];
  let current = "";
  let currentBytes = 0;
  let limit = 75;
  for (const ch of line) {
    const chBytes = encoder.encode(ch).length;
    if (currentBytes + chBytes > limit) {
      out.push(current);
      current = " " + ch;
      currentBytes = 1 + chBytes;
      limit = 75;
    } else {
      current += ch;
      currentBytes += chBytes;
    }
  }
  if (current.length > 0) out.push(current);
  return out.join("\r\n");
}

function paramValue(value: string): string {
  // Quote parameter values that contain special characters.
  if (/[",;: ]/.test(value)) return `"${value.replace(/"/g, "'")}"`;
  return value;
}

export function buildIcs(input: IcsInput, domain: string, organizerEmail: string): string {
  const now = formatIcsDate(Math.floor((input.nowMs ?? Date.now()) / 1000));
  const cancelled = input.method === "CANCEL";
  const description = cancelled
    ? `This call is cancelled. Book again: ${input.manageUrl}`
    : `Change or cancel: ${input.manageUrl}`;
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//FlowPoint AI//Booking//EN",
    "CALSCALE:GREGORIAN",
    `METHOD:${input.method}`,
    "BEGIN:VEVENT",
    `UID:${input.id}@${domain}`,
    `DTSTAMP:${now}`,
    `DTSTART:${formatIcsDate(input.slotStart)}`,
    `DTEND:${formatIcsDate(input.slotEnd)}`,
    `SEQUENCE:${input.sequence}`,
    `STATUS:${cancelled ? "CANCELLED" : "CONFIRMED"}`,
    `SUMMARY:${escapeIcsText("FlowPoint call")}`,
    `ORGANIZER;CN=${paramValue("FlowPoint AI")}:mailto:${organizerEmail}`,
    `ATTENDEE;CN=${paramValue(input.name)};RSVP=FALSE:mailto:${input.email}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
  ];
  if (input.meetingLink && !cancelled) {
    lines.push(`LOCATION:${escapeIcsText(input.meetingLink)}`);
  }
  lines.push("END:VEVENT", "END:VCALENDAR");
  return lines.map((line) => foldIcsLine(line)).join("\r\n") + "\r\n";
}

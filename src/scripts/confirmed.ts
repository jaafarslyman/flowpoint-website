import { BOOK_COPY } from "../content/pages/book.ts";
import { CONTACT_EMAIL } from "../content/site.ts";
import { buildBookingIcs, type EmailBooking } from "../shared/emails.ts";
import { formatDateLong, formatShortTz, formatTime } from "../shared/time.ts";
import { stampLand } from "./motion.ts";

const c = BOOK_COPY.confirmed;

interface ApiBooking {
  id: string;
  slot_start: string;
  slot_end: string;
  status: "confirmed" | "cancelled";
  name: string;
  email: string;
  agency: string;
  agency_size: string;
  ams: string;
  note: string;
  visitor_tz: string;
  ics_sequence?: number;
}

function getToken(): string | null {
  const params = new URLSearchParams(window.location.search);
  const fromQuery = params.get("token");
  if (fromQuery) return fromQuery;
  const hash = window.location.hash.replace(/^#/, "");
  if (hash) {
    const hashParams = new URLSearchParams(hash);
    return hashParams.get("token");
  }
  return null;
}

function downloadIcs(booking: ApiBooking, token: string): void {
  const manageUrl = `${window.location.origin}/book/manage/?token=${encodeURIComponent(token)}`;
  const emailBooking: EmailBooking = {
    id: booking.id,
    slot_start: Math.floor(Date.parse(booking.slot_start) / 1000),
    slot_end: Math.floor(Date.parse(booking.slot_end) / 1000),
    name: booking.name,
    email: booking.email,
    agency: booking.agency,
    agency_size: booking.agency_size,
    ams: booking.ams,
    note: booking.note,
    visitor_tz: booking.visitor_tz,
    ics_sequence: booking.ics_sequence ?? 0,
  };
  const ics = buildBookingIcs(emailBooking, manageUrl, { method: "REQUEST" });
  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "flowpoint-call.ics";
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function start(): Promise<void> {
  const content = document.querySelector<HTMLElement>("[data-confirmed-content]");
  const actions = document.querySelector<HTMLElement>("[data-confirmed-actions]");
  const stampBox = document.querySelector<HTMLElement>("[data-confirmed-stamp]");
  const tool = document.querySelector<HTMLElement>("[data-confirmed-tool]");
  const manageLink = document.querySelector<HTMLAnchorElement>("[data-manage-link]");
  const icsBtn = document.querySelector<HTMLButtonElement>("[data-download-ics]");
  if (!content) return;

  const token = getToken();
  const showMissing = (): void => {
    content.textContent = "";
    const p = document.createElement("p");
    p.className = "body-large";
    p.append(`${c.missing} `);
    const a = document.createElement("a");
    a.className = "text-link";
    a.href = `mailto:${CONTACT_EMAIL}`;
    a.textContent = CONTACT_EMAIL;
    p.append(a, ".");
    content.append(p);
  };

  if (!token) {
    showMissing();
    return;
  }

  try {
    const res = await fetch(`/api/booking?token=${encodeURIComponent(token)}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!res.ok) {
      showMissing();
      return;
    }
    const data = (await res.json()) as { booking?: ApiBooking };
    const booking = data.booking;
    if (!booking) {
      showMissing();
      return;
    }
    const startMs = Date.parse(booking.slot_start);
    const tz = booking.visitor_tz || "UTC";
    const date = formatDateLong(startMs, tz);
    const time = formatTime(startMs, tz);
    const tzShort = formatShortTz(tz, startMs);

    content.textContent = "";
    const p = document.createElement("p");
    if (booking.status === "cancelled") {
      p.append("This call is cancelled. Book a new time any time. ");
      const link = document.createElement("a");
      link.className = "text-link";
      link.href = "/book/";
      link.textContent = "Book a new time";
      p.append(link, ".");
    } else {
      const strongDate = document.createElement("strong");
      strongDate.textContent = `${date} at ${time}`;
      const strongEmail = document.createElement("strong");
      strongEmail.textContent = booking.email;
      p.append(
        strongDate,
        ` (${tzShort}, ${tz}). A confirmation and a calendar invite are on their way to `,
        strongEmail,
        ".",
      );
    }
    content.append(p);

    if (booking.status === "confirmed") {
      if (actions) actions.hidden = false;
      if (tool) tool.hidden = false;
      if (manageLink) manageLink.href = `/book/manage/?token=${encodeURIComponent(token)}`;
      if (icsBtn) {
        icsBtn.addEventListener("click", () => downloadIcs(booking, token));
      }
      if (stampBox) {
        stampBox.hidden = false;
        stampLand(stampBox);
      }
    }
  } catch {
    showMissing();
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => void start());
} else {
  void start();
}

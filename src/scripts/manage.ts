import { BOOKING } from "../content/site.ts";
import { BOOK_COPY } from "../content/pages/book.ts";
import {
  addDaysToKey,
  dateKeyInTz,
  formatDateLong,
  formatDateShort,
  formatShortTz,
  formatTime,
  tzDisplay,
} from "../shared/time.ts";
import { stampLand } from "./motion.ts";

const c = BOOK_COPY.manage;
const m = BOOK_COPY;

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
}

function getToken(): string | null {
  const params = new URLSearchParams(window.location.search);
  const fromQuery = params.get("token");
  if (fromQuery) return fromQuery;
  const hash = window.location.hash.replace(/^#/, "");
  if (hash) return new URLSearchParams(hash).get("token");
  return null;
}

function start(): void {
  const content = document.querySelector<HTMLElement>("[data-manage-content]");
  const errorBox = document.querySelector<HTMLElement>("[data-manage-error]");
  const stampBox = document.querySelector<HTMLElement>("[data-manage-stamp]");
  if (!content) return;

  let token = getToken();
  let booking: ApiBooking | null = null;
  let slots: number[] = [];
  let selectedStart: number | null = null;
  let view: "loading" | "summary" | "pick" | "cancelled" | "moved" | "invalid" = "loading";

  const setError = (text: string): void => {
    if (!errorBox) return;
    errorBox.textContent = text;
    errorBox.hidden = !text;
  };

  const landStamp = (): void => {
    if (!stampBox) return;
    stampBox.hidden = false;
    stampBox.classList.remove("is-landed");
    stampLand(stampBox);
  };

  const paragraph = (text: string, className?: string): HTMLParagraphElement => {
    const p = document.createElement("p");
    if (className) p.className = className;
    p.textContent = text;
    return p;
  };

  const linkButton = (label: string, href: string, className = "btn btn--outline"): HTMLAnchorElement => {
    const a = document.createElement("a");
    a.className = className;
    a.href = href;
    a.textContent = label;
    return a;
  };

  const renderInvalid = (): void => {
    content.textContent = "";
    content.append(paragraph(c.invalid, "manage-notice"));
    content.append(linkButton(c.bookNew, "/book/", "btn btn--primary"));
  };

  const renderSummary = (): void => {
    if (!booking) return;
    content.textContent = "";
    const card = document.createElement("div");
    card.className = "manage-card";
    card.append(paragraph(c.current, "mono label"));
    const ms = Date.parse(booking.slot_start);
    const tz = booking.visitor_tz || "UTC";
    card.append(paragraph(formatDateLong(ms, tz), "manage-slot"));
    card.append(paragraph(`${formatTime(ms, tz)} (${formatShortTz(tz, ms)}, ${tz})`, "mono"));
    const meta = document.createElement("div");
    meta.className = "manage-meta";
    meta.append(paragraph(`${booking.name} · ${booking.email}`, "manage-sub"));
    if (booking.agency) meta.append(paragraph(booking.agency, "manage-sub"));
    card.append(meta);
    const actions = document.createElement("div");
    actions.className = "manage-actions";
    const pickBtn = document.createElement("button");
    pickBtn.type = "button";
    pickBtn.className = "btn btn--primary";
    pickBtn.textContent = c.pickNew;
    pickBtn.addEventListener("click", () => void showPick());
    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "btn btn--outline";
    cancelBtn.textContent = c.cancel;
    cancelBtn.addEventListener("click", openCancelDialog);
    actions.append(pickBtn, cancelBtn);
    card.append(actions);
    content.append(card);
  };

  const showCancelled = (): void => {
    content.textContent = "";
    content.append(paragraph(c.cancelled.replace("{email}", booking?.email || "your email"), "manage-notice"));
    content.append(linkButton(c.bookNew, "/book/", "btn btn--primary"));
    landStamp();
  };

  const showMoved = (): void => {
    content.textContent = "";
    content.append(paragraph(c.moved, "manage-notice"));
    if (booking) {
      const ms = Date.parse(booking.slot_start);
      const tz = booking.visitor_tz || "UTC";
      content.append(paragraph(`${formatDateLong(ms, tz)} at ${formatTime(ms, tz)} (${formatShortTz(tz, ms)}, ${tz})`, "manage-sub"));
    }
    const actions = document.createElement("div");
    actions.className = "manage-actions";
    const pickBtn = document.createElement("button");
    pickBtn.type = "button";
    pickBtn.className = "btn btn--primary";
    pickBtn.textContent = c.pickNew;
    pickBtn.addEventListener("click", () => void showPick());
    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "btn btn--outline";
    cancelBtn.textContent = c.cancel;
    cancelBtn.addEventListener("click", openCancelDialog);
    actions.append(pickBtn, cancelBtn);
    content.append(actions);
    landStamp();
  };

  const showPick = async (): Promise<void> => {
    view = "pick";
    setError("");
    content.textContent = "";
    const wrap = document.createElement("div");
    wrap.className = "manage-card";
    wrap.append(paragraph(c.pickHeading, "h3"));
    content.append(wrap);
    wrap.append(paragraph(m.states.loading, "loading-line mono"));
    try {
      const from = dateKeyInTz(Date.now(), BOOKING.ownerTimezone);
      const to = addDaysToKey(from, BOOKING.windowDays - 1);
      const res = await fetch(`/api/availability?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`, {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { slots?: string[] };
      const currentStart = booking ? Math.floor(Date.parse(booking.slot_start) / 1000) : null;
      slots = (data.slots ?? [])
        .map((iso) => Math.floor(Date.parse(iso) / 1000))
        .filter((n) => Number.isFinite(n) && n !== currentStart)
        .sort((a, b) => a - b);
      renderPick(wrap);
    } catch {
      wrap.textContent = "";
      wrap.append(paragraph(c.pickHeading, "h3"));
      wrap.append(paragraph(m.states.network, "form-status is-error"));
      wrap.append(paragraph(c.back, "manage-sub"));
      const back = document.createElement("button");
      back.type = "button";
      back.className = "btn btn--outline";
      back.textContent = c.back;
      back.addEventListener("click", () => renderSummary());
      wrap.append(back);
    }
  };

  const renderPick = (wrap: HTMLElement): void => {
    wrap.textContent = "";
    wrap.append(paragraph(c.pickHeading, "h3"));
    const tz = booking?.visitor_tz || Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    if (slots.length === 0) {
      wrap.append(paragraph(m.states.empty));
      const back = document.createElement("button");
      back.type = "button";
      back.className = "btn btn--outline";
      back.textContent = c.back;
      back.addEventListener("click", () => renderSummary());
      wrap.append(back);
      return;
    }
    wrap.append(paragraph(`Times shown in ${tzDisplay(tz)}.`, "mono"));
    const pickWrap = document.createElement("div");
    pickWrap.className = "manage-pick";
    let moveBtn: HTMLButtonElement | null = null;
    // Group the nearest 10 open days.
    const byDay = new Map<string, number[]>();
    for (const s of slots) {
      const key = dateKeyInTz(s * 1000, tz);
      const list = byDay.get(key) ?? [];
      list.push(s);
      byDay.set(key, list);
    }
    const days = [...byDay.keys()].slice(0, 10);
    for (const day of days) {
      const list = byDay.get(day) ?? [];
      if (list.length === 0) continue;
      const label = document.createElement("p");
      label.className = "slot-area-label";
      label.textContent = formatDateLong(list[0] * 1000, tz);
      pickWrap.append(label);
      const group = document.createElement("div");
      group.className = "slot-list";
      group.setAttribute("role", "group");
      group.setAttribute("aria-label", formatDateLong(list[0] * 1000, tz));
      for (const s of list) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "slot-btn";
        btn.textContent = formatTime(s * 1000, tz);
        btn.setAttribute("aria-pressed", String(selectedStart === s));
        btn.addEventListener("click", () => {
          selectedStart = s;
          group.querySelectorAll<HTMLButtonElement>(".slot-btn").forEach((b) => {
            b.setAttribute("aria-pressed", String(b === btn));
          });
          if (moveBtn) moveBtn.disabled = false;
        });
        group.append(btn);
      }
      pickWrap.append(group);
      const hr = document.createElement("hr");
      hr.className = "hairline";
      pickWrap.append(hr);
    }
    wrap.append(pickWrap);
    const actions = document.createElement("div");
    actions.className = "manage-actions";
    const back = document.createElement("button");
    back.type = "button";
    back.className = "btn btn--outline";
    back.textContent = c.back;
    back.addEventListener("click", () => renderSummary());
    const move = document.createElement("button");
    moveBtn = move;
    move.type = "button";
    move.className = "btn btn--primary";
    move.textContent = c.moveButton;
    move.disabled = selectedStart === null;
    move.addEventListener("click", () => void submitReschedule(move));
    actions.append(back, move);
    wrap.append(actions);
    wrap.append(paragraph("", "form-status is-error"));
  };

  const submitReschedule = async (button: HTMLButtonElement): Promise<void> => {
    if (!token || selectedStart === null) return;
    setError("");
    button.disabled = true;
    const status = content?.querySelector<HTMLElement>(".manage-intent, .form-status");
    const statusText = status ?? document.createElement("p");
    statusText.className = "booking-status";
    statusText.textContent = "Moving...";
    try {
      const res = await fetch("/api/booking/reschedule", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ token, slot_start: selectedStart }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        slot_start?: string;
        manage_url?: string;
        error?: string;
      };
      if (res.ok && data.ok) {
        if (data.manage_url) {
          try {
            const newToken = new URL(data.manage_url).searchParams.get("token");
            if (newToken) {
              token = newToken;
              window.history.replaceState(null, "", `/book/manage/?token=${encodeURIComponent(newToken)}`);
            }
          } catch {
            /* keep old token; the email has the new link */
          }
        }
        if (booking) {
          if (data.slot_start) booking.slot_start = data.slot_start;
          const end = new Date(Date.parse(booking.slot_start) + BOOKING.slotMinutes * 60000).toISOString();
          booking.slot_end = end;
        }
        view = "moved";
        showMoved();
        return;
      }
      button.disabled = false;
      if (res.status === 409) {
        statusText.textContent = m.states.slotTaken;
        statusText.className = "form-status is-error";
        // Refresh nearest open times.
        const current = booking;
        void showPick().then(() => {
          if (current) setError(m.states.slotTaken);
        });
        return;
      }
      if (res.status === 404) {
        view = "invalid";
        renderInvalid();
        return;
      }
      statusText.textContent = m.states.network;
      statusText.className = "form-status is-error";
    } catch {
      button.disabled = false;
      statusText.textContent = m.states.network;
      statusText.className = "form-status is-error";
    }
  };

  const openCancelDialog = (): void => {
    const backdrop = document.createElement("div");
    backdrop.className = "dialog-backdrop";
    const dialog = document.createElement("div");
    dialog.className = "dialog";
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-labelledby", "cancel-dialog-title");
    const title = document.createElement("h2");
    title.id = "cancel-dialog-title";
    title.className = "dialog-title";
    title.textContent = c.cancelConfirm;
    const text = document.createElement("p");
    text.className = "dialog-text";
    text.textContent = "You can book again any time.";
    const actions = document.createElement("div");
    actions.className = "dialog-actions";
    const keep = document.createElement("button");
    keep.type = "button";
    keep.className = "btn btn--primary";
    keep.textContent = c.cancelKeep;
    const confirm = document.createElement("button");
    confirm.type = "button";
    confirm.className = "btn btn--outline";
    confirm.textContent = c.cancelYes;
    actions.append(keep, confirm);
    dialog.append(title, text, actions);
    backdrop.append(dialog);
    document.body.append(backdrop);

    const close = (): void => {
      backdrop.remove();
      document.removeEventListener("keydown", onKey);
    };
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === "Escape") close();
      if (event.key === "Tab") {
        event.preventDefault();
        (document.activeElement === keep ? confirm : keep).focus();
      }
    };
    document.addEventListener("keydown", onKey);
    backdrop.addEventListener("mousedown", (event) => {
      if (event.target === backdrop) close();
    });
    keep.addEventListener("click", () => {
      close();
      content.querySelector<HTMLButtonElement>(".manage-actions .btn--outline")?.focus();
    });
    confirm.addEventListener("click", async () => {
      confirm.disabled = true;
      try {
        const res = await fetch("/api/booking/cancel", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ token }),
        });
        if (res.ok) {
          close();
          if (booking) booking.status = "cancelled";
          view = "cancelled";
          showCancelled();
          return;
        }
        if (res.status === 404) {
          close();
          view = "invalid";
          renderInvalid();
          return;
        }
        confirm.disabled = false;
        setError(m.states.network);
      } catch {
        confirm.disabled = false;
        setError(m.states.network);
      }
    });
    keep.focus();
  };

  const load = async (): Promise<void> => {
    if (!token) {
      view = "invalid";
      renderInvalid();
      return;
    }
    try {
      const res = await fetch(`/api/booking?token=${encodeURIComponent(token)}`, {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      if (!res.ok) {
        view = "invalid";
        renderInvalid();
        return;
      }
      const data = (await res.json()) as { booking?: ApiBooking };
      if (!data.booking) {
        view = "invalid";
        renderInvalid();
        return;
      }
      booking = data.booking;
      if (booking.status === "cancelled") {
        content.textContent = "";
        content.append(paragraph("This booking is cancelled.", "manage-notice"));
        content.append(paragraph("A new time takes a few taps.", "manage-sub"));
        content.append(linkButton(c.bookNew, "/book/", "btn btn--primary"));
        return;
      }
      view = "summary";
      renderSummary();
    } catch {
      content.textContent = "";
      content.append(paragraph(m.states.network));
      content.append(linkButton(c.bookNew, "/book/", "btn btn--outline"));
    }
  };

  void load();
  void view;
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", start);
} else {
  start();
}

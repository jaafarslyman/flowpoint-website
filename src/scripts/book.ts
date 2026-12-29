import { BOOKING } from "../content/site.ts";
import { BOOK_COPY } from "../content/pages/book.ts";
import {
  addDaysToKey,
  dateKeyInTz,
  formatDateLong,
  formatShortTz,
  formatTime,
  isValidTimeZone,
  tzDisplay,
} from "../shared/time.ts";
import { countSlotsByDay, formatKey, slotsByDay } from "../shared/datepicker.ts";
import { createDatePicker, type DatePickerHandle } from "./datepicker.ts";
import { DUR, EASE, Flip, gsap, prefersReducedMotion, stampLand } from "./motion.ts";

const c = BOOK_COPY;
const TZ_KEY = "flowpoint_tz";

interface ApiBookingResponse {
  id: string;
  slot_start: string;
  manage_url: string;
}

function getStorageTz(): string | null {
  try {
    const tz = window.sessionStorage.getItem(TZ_KEY);
    return tz && isValidTimeZone(tz) ? tz : null;
  } catch {
    return null;
  }
}

function setStorageTz(tz: string): void {
  try {
    window.sessionStorage.setItem(TZ_KEY, tz);
  } catch {
    /* session storage can be blocked; the choice then lasts for this page only */
  }
}

function browserTz(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return tz && isValidTimeZone(tz) ? tz : "America/New_York";
  } catch {
    return "America/New_York";
  }
}

function timezoneList(current: string): string[] {
  let list: string[] = [];
  try {
    const intl = Intl as unknown as { supportedValuesOf?: (key: string) => string[] };
    if (typeof intl.supportedValuesOf === "function") list = intl.supportedValuesOf("timeZone");
  } catch {
    list = [];
  }
  if (list.length === 0) {
    list = [
      "UTC",
      "America/New_York",
      "America/Chicago",
      "America/Denver",
      "America/Los_Angeles",
      "America/Phoenix",
      "Europe/London",
      "Europe/Berlin",
      "Asia/Tokyo",
      "Australia/Sydney",
    ];
  }
  const set = new Set(list);
  set.add(current);
  return [...set].sort((a, b) => a.localeCompare(b));
}

function start(): void {
  const root = document.querySelector<HTMLElement>(".booking-section");
  if (!root) return;

  const form = root.querySelector<HTMLFormElement>("[data-booking-form]");
  const panels = Array.from(root.querySelectorAll<HTMLElement>("[data-step-panel]"));
  const stepItems = Array.from(root.querySelectorAll<HTMLElement>("[data-booking-step]"));
  const summary = root.querySelector<HTMLElement>("[data-booking-error-summary]");
  const summaryList = root.querySelector<HTMLElement>("[data-booking-error-list]");
  const slotArea = root.querySelector<HTMLElement>("[data-slot-area]");
  const pickerMount = root.querySelector<HTMLElement>("[data-datepicker-mount]");
  const slotHead = root.querySelector<HTMLElement>("[data-slot-head]");
  const slotSummary = root.querySelector<HTMLElement>("[data-slot-summary]");
  const emptyNote = root.querySelector<HTMLElement>("[data-booking-empty]");
  const bookingFallback = root.querySelector<HTMLElement>("[data-booking-fallback]");
  const tzLabel = root.querySelector<HTMLElement>("[data-tz-label]");
  const tzChange = root.querySelector<HTMLButtonElement>("[data-tz-change]");
  const tzWrap = root.querySelector<HTMLElement>("[data-tz-wrap]");
  const tzSelect = root.querySelector<HTMLSelectElement>("[data-tz-select]");
  const tzApply = root.querySelector<HTMLButtonElement>("[data-tz-apply]");
  const ticket = root.querySelector<HTMLElement>("[data-ticket]");
  const ticketDate = root.querySelector<HTMLElement>("[data-ticket-date]");
  const ticketTime = root.querySelector<HTMLElement>("[data-ticket-time]");
  const ticketTz = root.querySelector<HTMLElement>("[data-ticket-tz]");
  const ticketStatus = root.querySelector<HTMLElement>("[data-ticket-status]");
  const review = root.querySelector<HTMLElement>("[data-review]");
  const bookingStatus = root.querySelector<HTMLElement>("[data-booking-status]");
  const confirmBtn = root.querySelector<HTMLButtonElement>("[data-confirm-button]");
  const stepContinue = root.querySelector<HTMLButtonElement>("[data-step-continue]");
  if (
    !stepContinue ||
    !form ||
    panels.length === 0 ||
    !summary ||
    !summaryList ||
    !slotArea ||
    !pickerMount ||
    !slotHead ||
    !slotSummary ||
    !emptyNote ||
    !tzLabel ||
    !tzChange ||
    !tzWrap ||
    !tzSelect ||
    !tzApply ||
    !ticket ||
    !ticketDate ||
    !ticketTime ||
    !ticketTz ||
    !ticketStatus ||
    !review ||
    !bookingStatus ||
    !confirmBtn
  ) {
    return;
  }

  let visitorTz = getStorageTz() || browserTz();
  let slots: number[] = [];
  let slotsByVisitorDay: Record<string, number[]> = {};
  let dayCounts: Record<string, number> = {};
  let todayVisitorKey = dateKeyInTz(Date.now(), visitorTz);
  let selectedDay: string | null = null;
  let selectedStart: number | null = null;
  let currentStep = 1;
  let submitting = false;
  let picker: DatePickerHandle | null = null;
  let loadedTo = "";
  let loadingAvailability = true;
  let availabilityError = false;
  const windowDays = BOOKING.windowDays;

  // Mounts let the ticket follow the user through the steps.
  const ticketHome = ticket.parentElement as HTMLElement;
  const mounts: Record<number, HTMLElement> = {};
  panels.forEach((panel) => {
    const step = Number(panel.dataset.stepPanel);
    const mount = document.createElement("div");
    mount.className = "ticket-mount";
    mount.hidden = true;
    panel.prepend(mount);
    mounts[step] = mount;
  });

  const notice = document.createElement("p");
  notice.className = "form-status is-error";
  notice.hidden = true;
  notice.setAttribute("role", "alert");
  slotArea.parentElement?.before(notice);

  const showNotice = (text: string): void => {
    notice.textContent = text;
    notice.hidden = !text;
  };

  /* ---------- Timezone ---------- */
  const renderTzSelect = (): void => {
    tzSelect.textContent = "";
    for (const tz of timezoneList(visitorTz)) {
      const option = document.createElement("option");
      option.value = tz;
      option.textContent = tz;
      if (tz === visitorTz) option.selected = true;
      tzSelect.append(option);
    }
  };

  const renderTzLabel = (): void => {
    tzLabel.textContent = tzDisplay(visitorTz);
  };

  tzChange.addEventListener("click", () => {
    const willOpen = tzWrap.hidden;
    tzWrap.hidden = !willOpen;
    tzChange.setAttribute("aria-expanded", String(willOpen));
    if (willOpen) tzSelect.focus();
  });

  tzApply.addEventListener("click", () => {
    const next = tzSelect.value;
    if (!isValidTimeZone(next)) return;
    visitorTz = next;
    setStorageTz(next);
    tzWrap.hidden = true;
    tzChange.setAttribute("aria-expanded", "false");
    clearSelection(true);
    recomputeDays();
    if (selectedDay && !(slotsByVisitorDay[selectedDay]?.length)) selectedDay = null;
    renderTzLabel();
    picker?.update({ counts: dayCounts, todayKey: todayVisitorKey, maxKey: pickerMaxKey() });
    if (selectedDay) picker?.setValue(selectedDay);
    renderSlots(true);
    tzChange.focus();
  });

  tzSelect.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      tzWrap.hidden = true;
      tzChange.setAttribute("aria-expanded", "false");
      tzChange.focus();
    }
  });

  /* ---------- Error handling ---------- */
  const fieldMessages: Record<string, string> = {
    name: c.validation.name,
    email: c.validation.email,
    agency: c.validation.agency,
    agency_size: "Choose your agency size.",
    ams: "Choose your agency management system, or Not sure.",
    note: "Keep the note under 2,000 characters.",
    consent: c.validation.consent,
    slot_start: c.validation.slot,
  };
  const fieldLabels: Record<string, string> = {
    name: c.fields.name,
    email: c.fields.email,
    agency: c.fields.agency,
    agency_size: c.fields.size,
    ams: c.fields.ams,
    note: c.fields.note,
    consent: "Consent",
    slot_start: "Time",
  };
  const inputId: Record<string, string> = {
    name: "book-name",
    email: "book-email",
    agency: "book-agency",
    agency_size: "book-agency-size",
    ams: "book-ams",
    note: "book-note",
    consent: "book-consent",
  };

  const clearErrors = (): void => {
    summary.hidden = true;
    summaryList.textContent = "";
    root.querySelectorAll<HTMLElement>("[data-error-for]").forEach((node) => {
      node.hidden = true;
      node.textContent = "";
    });
    root.querySelectorAll<HTMLElement>("[data-field]").forEach((node) => node.classList.remove("field--error"));
    root.querySelectorAll<HTMLElement>("[aria-invalid]").forEach((node) => node.removeAttribute("aria-invalid"));
    form.querySelectorAll<HTMLElement>("[aria-invalid]").forEach((node) => node.removeAttribute("aria-invalid"));
  };

  const showErrors = (errors: Record<string, string>, focus = true): void => {
    clearErrors();
    const keys = Object.keys(errors);
    if (keys.length === 0) return;
    for (const key of keys) {
      const message = fieldMessages[key] || "Check this field.";
      const errorEl = root.querySelector<HTMLElement>(`[data-error-for="${key}"]`);
      if (errorEl) {
        errorEl.textContent = message;
        errorEl.hidden = false;
      }
      const wrapper =
        root.querySelector<HTMLElement>(`[data-field="${key}"]`) ??
        form.querySelector<HTMLElement>(`[data-field="${key}"]`);
      wrapper?.classList.add("field--error");
      const input = root.querySelector<HTMLElement>(`#${inputId[key] ?? ""}`);
      input?.setAttribute("aria-invalid", "true");
    }
    summaryList.textContent = "";
    for (const key of keys) {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = `#${inputId[key] ?? "book-name"}`;
      a.textContent = `${fieldLabels[key] || "Field"}: ${fieldMessages[key] || "Check this field."}`;
      a.addEventListener("click", (event) => {
        event.preventDefault();
        const target = root.querySelector<HTMLElement>(`#${inputId[key] ?? ""}`);
        target?.focus();
      });
      li.append(a);
      summaryList.append(li);
    }
    summary.hidden = false;
    if (focus) summary.focus();
  };

  /* ---------- Availability ---------- */
  const ownerToday = (): string => dateKeyInTz(Date.now(), BOOKING.ownerTimezone);
  const maxOwnerKey = (): string => addDaysToKey(ownerToday(), windowDays - 1);
  const pickerMaxKey = (): string => addDaysToKey(dateKeyInTz(Date.now(), visitorTz), windowDays + 1);

  const recomputeDays = (): void => {
    todayVisitorKey = dateKeyInTz(Date.now(), visitorTz);
    slotsByVisitorDay = slotsByDay(slots, visitorTz);
    dayCounts = countSlotsByDay(slots, visitorTz);
  };

  const renderSlotAreaMessage = (message: string, withContact = false): void => {
    slotArea.textContent = "";
    const p = document.createElement("p");
    p.className = "loading-line mono";
    p.textContent = message;
    slotArea.append(p);
    if (withContact) {
      slotArea.append(" ");
      const a = document.createElement("a");
      a.className = "text-link";
      a.href = "/contact/";
      a.textContent = "Send a note instead";
      slotArea.append(a, ".");
    }
  };

  const renderSlots = (animate = false): void => {
    slotArea.textContent = "";
    if (loadingAvailability) {
      slotHead.hidden = true;
      renderSlotAreaMessage(c.states.loading);
      return;
    }
    if (availabilityError) {
      slotHead.hidden = true;
      renderSlotAreaMessage(c.states.network);
      return;
    }
    if (!selectedDay) {
      slotHead.hidden = true;
      if (slots.length === 0) renderSlotAreaMessage(c.states.empty, true);
      else renderSlotAreaMessage("Pick a date to see open times.");
      return;
    }
    const list = slotsByVisitorDay[selectedDay] ?? [];
    if (list.length === 0) {
      slotHead.hidden = true;
      renderSlotAreaMessage("No open times on this day.");
      return;
    }
    if (slotsByVisitorDay[selectedDay]) {
      slotHead.hidden = false;
      if (slotSummary) slotSummary.textContent = `${formatKey(selectedDay, "short")} · ${list.length} open`;
    }
    const wrap = document.createElement("div");
    wrap.className = "slot-list";
    wrap.setAttribute("role", "group");
    wrap.setAttribute("aria-label", `Open times on ${formatKey(selectedDay, "long")}`);
    for (const startSec of list) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "slot-btn";
      btn.textContent = formatTime(startSec * 1000, visitorTz);
      btn.dataset.start = String(startSec);
      btn.setAttribute("aria-pressed", String(selectedStart === startSec));
      btn.addEventListener("click", () => chooseSlot(startSec));
      wrap.append(btn);
    }
    slotArea.append(wrap);
    if (animate && !prefersReducedMotion()) {
      slotArea.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: "ease-out" });
    }
  };

  const onPickDate = (key: string | null): void => {
    if (key === selectedDay) {
      renderSlots();
      return;
    }
    selectedDay = key;
    clearSelection(true);
    showNotice("");
    renderSlots(true);
  };

  const updateTicket = (): void => {
    if (selectedStart === null) {
      ticket.hidden = true;
      return;
    }
    const ms = selectedStart * 1000;
    ticket.hidden = false;
    ticketDate.textContent = formatDateLong(ms, visitorTz);
    ticketTime.textContent = formatTime(ms, visitorTz);
    ticketTz.textContent = `${formatShortTz(visitorTz, ms)} · ${visitorTz}`;
    ticketStatus.textContent = "Held while you finish";
    ticket.classList.remove("is-stamped", "is-landed");
  };

  const clearSelection = (hideTicket = true): void => {
    selectedStart = null;
    stepContinue.disabled = true;
    if (hideTicket) {
      ticket.hidden = true;
      ticket.classList.remove("is-stamped", "is-landed");
    }
    root.querySelectorAll<HTMLButtonElement>(".slot-btn").forEach((btn) => {
      btn.setAttribute("aria-pressed", "false");
    });
  };

  const chooseSlot = (startSec: number): void => {
    selectedStart = startSec;
    showNotice("");
    clearErrors();
    root.querySelectorAll<HTMLButtonElement>(".slot-btn").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(Number(btn.dataset.start) === startSec));
    });
    const wasHidden = ticket.hidden;
    stepContinue.disabled = false;
    updateTicket();
    if (wasHidden && !prefersReducedMotion()) {
      gsap.fromTo(ticket, { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: DUR[3], ease: EASE.out, clearProps: "transform" });
    }
    // Announce the held time.
    ticketStatus.textContent = "Held while you finish";
  };

  // The hand-booking note appears only if loading fails or takes over 8 seconds.
  let slowFallbackTimer = 0;
  const revealBookingFallback = (): void => {
    window.clearTimeout(slowFallbackTimer);
    if (bookingFallback) bookingFallback.hidden = false;
  };
  const settleBookingFallback = (): void => {
    window.clearTimeout(slowFallbackTimer);
    if (bookingFallback) bookingFallback.hidden = true;
  };

  // Availability is read from /api/availability only. The API takes up to 31 days per
  // call, so the booking window is read in ranges. Nothing is invented for a day or
  // month that the API did not return.
  let chain: Promise<void> = Promise.resolve();

  const fetchChunk = async (from: string, to: string): Promise<boolean> => {
    try {
      const res = await fetch(`/api/availability?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`, {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { slots?: string[] };
      const merged = new Set<number>(slots);
      for (const iso of data.slots ?? []) {
        const sec = Math.floor(Date.parse(iso) / 1000);
        if (Number.isFinite(sec)) merged.add(sec);
      }
      slots = [...merged].sort((a, b) => a - b);
      loadedTo = to;
      loadingAvailability = false;
      availabilityError = false;
      recomputeDays();
      settleBookingFallback();
      renderTzLabel();
      picker?.update({ loading: false, counts: dayCounts, todayKey: todayVisitorKey, maxKey: pickerMaxKey() });
      renderSlots();
      return true;
    } catch {
      loadingAvailability = false;
      availabilityError = true;
      picker?.update({ loading: false });
      revealBookingFallback();
      renderSlots();
      emptyNote.hidden = true;
      return false;
    }
  };

  /** Load availability up to targetKey, one API range at a time. */
  const ensureRange = (targetKey: string): Promise<void> => {
    chain = chain.then(async () => {
      const cap = targetKey < maxOwnerKey() ? targetKey : maxOwnerKey();
      while (loadedTo < cap) {
        const from = loadedTo ? addDaysToKey(loadedTo, 1) : ownerToday();
        const limit = addDaysToKey(from, 30);
        const to = limit < cap ? limit : cap;
        const ok = await fetchChunk(from, to);
        if (!ok) break;
      }
    });
    return chain;
  };

  const onNeedRange = (toKey: string): void => {
    if (loadingAvailability || availabilityError) return;
    if (!loadedTo || toKey > loadedTo) void ensureRange(toKey);
  };

  const loadAvailability = async (): Promise<void> => {
    loadingAvailability = true;
    availabilityError = false;
    loadedTo = "";
    slots = [];
    dayCounts = {};
    slotsByVisitorDay = {};
    selectedDay = null;
    if (bookingFallback) bookingFallback.hidden = true;
    window.clearTimeout(slowFallbackTimer);
    slowFallbackTimer = window.setTimeout(revealBookingFallback, 8000);
    picker?.setValue(null);
    picker?.update({ loading: true, counts: {} });
    renderSlots();
    await ensureRange(maxOwnerKey());
  };

  /* ---------- Steps ---------- */
  const moveTicket = (step: number): void => {
    const target = step === 1 ? ticketHome : mounts[step];
    if (!target || ticket.parentElement === target) return;
    if (prefersReducedMotion()) {
      target.append(ticket);
      return;
    }
    const state = Flip.getState(ticket);
    target.append(ticket);
    Flip.from(state, { duration: DUR[3], ease: EASE.out, absolute: true, scale: true, clearProps: "transform" });
  };

  const setStep = (step: number, focus = true): void => {
    currentStep = step;
    panels.forEach((panel) => {
      panel.hidden = Number(panel.dataset.stepPanel) !== step;
    });
    stepItems.forEach((item) => {
      const n = Number(item.dataset.bookingStep);
      item.classList.toggle("is-current", n === step);
      item.classList.toggle("is-done", n < step);
      if (n === step) item.setAttribute("aria-current", "step");
      else item.removeAttribute("aria-current");
    });
    mounts[1].hidden = false;
    ticketHome.hidden = step !== 1;
    mounts[step].hidden = false;
    if (step > 1) moveTicket(step);
    if (focus) {
      const heading = root.querySelector<HTMLElement>(`[data-step-panel="${step}"] .h3`);
      heading?.setAttribute("tabindex", "-1");
      heading?.focus();
    }
  };

  const formValues = (): {
    name: string;
    email: string;
    agency: string;
    agency_size: string;
    ams: string;
    note: string;
    consent: boolean;
  } => {
    const get = (name: string): string => {
      const field = form.elements.namedItem(name);
      return field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement
        ? field.value
        : "";
    };
    const consentEl = form.elements.namedItem("consent");
    return {
      name: get("name").trim(),
      email: get("email").trim(),
      agency: get("agency").trim(),
      agency_size: get("agency_size"),
      ams: get("ams"),
      note: get("note").trim(),
      consent: consentEl instanceof HTMLInputElement ? consentEl.checked : false,
    };
  };

  const validateDetails = (): Record<string, string> => {
    const values = formValues();
    const errors: Record<string, string> = {};
    if (!values.name) errors.name = c.validation.name;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email)) errors.email = c.validation.email;
    if (!values.agency) errors.agency = c.validation.agency;
    if (!values.agency_size) errors.agency_size = "Choose your agency size.";
    if (!values.ams) errors.ams = "Choose your agency management system, or Not sure.";
    if (values.note.length > 2000) errors.note = "Keep the note under 2,000 characters.";
    if (!values.consent) errors.consent = c.validation.consent;
    return errors;
  };

  const renderReview = (): void => {
    review.textContent = "";
    if (selectedStart === null) return;
    const values = formValues();
    const rows: { label: string; value: string; serif?: boolean }[] = [
      { label: "Time", value: `${formatDateLong(selectedStart * 1000, visitorTz)} at ${formatTime(selectedStart * 1000, visitorTz)} (${formatShortTz(visitorTz)}, ${visitorTz})`, serif: true },
      { label: "Name", value: values.name },
      { label: "Work email", value: values.email },
      { label: "Agency", value: values.agency },
      { label: "Agency size", value: values.agency_size },
      { label: "Management system", value: values.ams },
    ];
    if (values.note) rows.push({ label: "Biggest headache", value: values.note });
    for (const row of rows) {
      const div = document.createElement("div");
      div.className = "review-row";
      const dt = document.createElement("dt");
      dt.textContent = row.label;
      const dd = document.createElement("dd");
      dd.textContent = row.value;
      if (row.serif) dd.className = "review-slot";
      div.append(dt, dd);
      review.append(div);
    }
  };

  stepContinue.addEventListener("click", () => {
    if (selectedStart === null) return;
    showNotice("");
    setStep(2);
  });
  root.querySelectorAll<HTMLButtonElement>("[data-step-back]").forEach((btn) => {
    btn.addEventListener("click", () => setStep(1));
  });
  root.querySelectorAll<HTMLButtonElement>("[data-step2-back]").forEach((btn) => {
    btn.addEventListener("click", () => setStep(2));
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submitting) return;
    if (currentStep === 2) {
      const errors = validateDetails();
      if (Object.keys(errors).length > 0) {
        showErrors(errors);
        return;
      }
      if (selectedStart === null) {
        showErrors({ slot_start: c.validation.slot });
        setStep(1, false);
        return;
      }
      clearErrors();
      renderReview();
      setStep(3);
      return;
    }
    if (currentStep !== 3) return;
    const errors = validateDetails();
    if (selectedStart === null) errors.slot_start = c.validation.slot;
    if (Object.keys(errors).length > 0) {
      showErrors(errors);
      if (errors.slot_start) setStep(1, false);
      return;
    }
    clearErrors();
    submitting = true;
    confirmBtn.disabled = true;
    bookingStatus.classList.remove("is-error");
    bookingStatus.textContent = "Booking...";
    const values = formValues();
    const honeypot = form.elements.namedItem("website");
    const startedAt = form.elements.namedItem("startedAt");
    const payload = {
      slot_start: selectedStart,
      name: values.name,
      email: values.email,
      agency: values.agency,
      agency_size: values.agency_size,
      ams: values.ams,
      note: values.note,
      visitor_tz: visitorTz,
      consent: values.consent,
      website: honeypot instanceof HTMLInputElement ? honeypot.value : "",
      startedAt: startedAt instanceof HTMLInputElement ? Number(startedAt.value) : 0,
    };
    try {
      const res = await fetch("/api/book", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = (await res.json()) as ApiBookingResponse;
        let token = "";
        try {
          token = new URL(data.manage_url).searchParams.get("token") || "";
        } catch {
          token = "";
        }
        ticket.classList.add("is-stamped");
        ticketStatus.textContent = "Approved. Sent by your agency.";
        if (!prefersReducedMotion()) {
          stampLand(ticket);
          await new Promise((resolve) => window.setTimeout(resolve, 820));
        } else {
          stampLand(ticket);
        }
        window.location.assign(token ? `/book/confirmed/?token=${encodeURIComponent(token)}` : "/book/confirmed/");
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { error?: string; fields?: Record<string, string> };
      submitting = false;
      confirmBtn.disabled = false;
      if (res.status === 429) {
        bookingStatus.textContent = c.states.rateLimited;
        bookingStatus.classList.add("is-error");
        return;
      }
      if (res.status === 409) {
        bookingStatus.textContent = c.states.slotTaken;
        bookingStatus.classList.add("is-error");
        await refreshAfterConflict();
        return;
      }
      if (res.status === 400 && data.error === "validation" && data.fields) {
        showErrors(data.fields);
        if (data.fields.slot_start) setStep(1, false);
        return;
      }
      bookingStatus.textContent = c.states.network;
      bookingStatus.classList.add("is-error");
    } catch {
      submitting = false;
      confirmBtn.disabled = false;
      bookingStatus.textContent = c.states.network;
      bookingStatus.classList.add("is-error");
    }
  });

  const refreshAfterConflict = async (): Promise<void> => {
    const oldStart = selectedStart;
    selectedStart = null;
    stepContinue.disabled = true;
    ticket.hidden = true;
    ticket.classList.remove("is-stamped", "is-landed");
    await loadAvailability();
    // Pick the nearest open slot after the one that was taken, if any.
    const nearest = slots.find((s) => oldStart === null || s >= oldStart) ?? slots[0];
    if (nearest !== undefined) {
      const day = dateKeyInTz(nearest * 1000, visitorTz);
      selectedDay = day;
      picker?.setValue(day);
      renderSlots(true);
    } else {
      picker?.setValue(null);
      renderSlots();
    }
    setStep(1, false);
    showNotice(c.states.slotTaken);
    const firstSlot = root.querySelector<HTMLButtonElement>(".slot-btn");
    firstSlot?.focus();
  };

  /* ---------- Boot ---------- */
  renderTzSelect();
  renderTzLabel();
  picker = createDatePicker(pickerMount, {
    todayKey: todayVisitorKey,
    timeZone: visitorTz,
    loading: true,
    onSelect: onPickDate,
    onNeedRange,
  });
  setStep(1, false);
  void loadAvailability();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", start);
} else {
  start();
}

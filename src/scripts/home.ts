import { BOOKING } from "../content/site.ts";
import { HOME_COPY } from "../content/pages/home.ts";
import { addDaysToKey, dateKeyInTz, formatTime, isValidTimeZone, tzDisplay } from "../shared/time.ts";
import { countSlotsByDay, formatKey, slotsByDay } from "../shared/datepicker.ts";
import { createDatePicker } from "./datepicker.ts";
import { Flip, gsap, prefersReducedMotion, stampLand } from "./motion.ts";

const STAMP_HTML =
  '<span class="stamp stamp--size-sm" role="img" aria-label="Approved"><svg viewBox="0 0 260 120" aria-hidden="true" focusable="false"><use href="#stamp-mark"></use></svg></span>';

/* ---------- Hero title ---------- */
// On phones the hero title, reveal and lane motion stay static so the first load stays light.
function isMobileViewport(): boolean {
  return window.matchMedia("(max-width: 900px)").matches;
}

function initHeroTitle(): void {
  // Part 3: the h1 is fully visible at load. No fade-in that delays it.
  // Intentionally a no-op; kept as a hook point.
}

/* ---------- Live desk: three lanes, three persistent cards ---------- */
interface DeskCard {
  source: string;
  subject: string;
}

const DESK_CARDS: DeskCard[] = [
  { source: "Northgate Mechanical", subject: "Certificate needed by five" },
  { source: "Kestrel Roofing", subject: "Scaffolding coverage question" },
  { source: "Cedar & Stone", subject: "Certificate for a new job" },
];

function initLiveDesk(): void {
  const desk = document.querySelector<HTMLElement>("[data-desk]");
  if (!desk) return;
  const lanes = Array.from(desk.querySelectorAll<HTMLElement>("[data-lane-items]"));
  if (lanes.length < 3) return;
  lanes.forEach((lane) => (lane.textContent = ""));

  const nodes = DESK_CARDS.map(() => {
    const node = document.createElement("div");
    node.className = "feed-item";
    return node;
  });

  const paint = (node: HTMLElement, card: DeskCard, lane: number): void => {
    node.className = "feed-item";
    if (lane === 0) node.classList.add("feed-item--urgent");
    if (lane === 1) node.classList.add("feed-item--person");
    if (lane === 2) node.classList.add("feed-item--done");
    node.textContent = "";
    const strong = document.createElement("strong");
    const span = document.createElement("span");
    // Part 3 lane content: New = request card with a "New" tag; Needs a person = the
    // coverage question; Done = the approved certificate. No approval label in New.
    if (lane === 2) {
      strong.textContent = "Approved certificate";
      span.textContent = card.subject;
    } else if (lane === 1) {
      strong.textContent = card.source;
      span.textContent = "Coverage question routed to a person";
    } else {
      strong.textContent = card.source;
      const tag = document.createElement("span");
      tag.className = "feed-tag";
      tag.textContent = "New";
      strong.append(tag);
      span.textContent = card.subject;
    }
    node.append(strong, span);
  };

  // Rest state: exactly one card per lane (New, Needs a person, Done).
  const laneOf = [0, 1, 2];
  nodes.forEach((node, i) => {
    paint(node, DESK_CARDS[i], laneOf[i]);
    lanes[laneOf[i]].append(node);
  });
  if (prefersReducedMotion() || isMobileViewport()) return;

  // Each card moves between lanes as the SAME element. No duplicates, no ghost card.
  const nextLane = (lane: number): number => (lane === 0 ? 2 : lane === 2 ? 1 : 0);
  const tl = gsap.timeline({ repeat: -1, repeatDelay: 1.2 });
  DESK_CARDS.forEach(() => {
    tl.call(() => {
      const state = Flip.getState(nodes);
      nodes.forEach((node, i) => {
        const to = nextLane(laneOf[i]);
        lanes[to].append(node);
        paint(node, DESK_CARDS[i], to);
        laneOf[i] = to;
      });
      Flip.from(state, { duration: 0.9, ease: "power2.inOut", absolute: true, scale: true, clearProps: "transform" });
    });
    tl.to({}, { duration: 2.4 });
  });
}

/* ---------- How it works: pinned story on desktop, stacked on mobile (Part 3) ----------
   Desktop: the left card shows the active step (counter, name, one sentence), the pill row
   and the right-column screen follow the scroll. Mobile: every step stacks with its own
   screen; no pinning. */
function initHowStory(): void {
  const section = document.querySelector<HTMLElement>("[data-how-story]");
  const pin = section?.querySelector<HTMLElement>("[data-how-pin]");
  if (!section || !pin) return;
  const items = HOME_COPY.how.items;
  const count = section.querySelector<HTMLElement>("[data-how-count]");
  const nameEl = section.querySelector<HTMLElement>("[data-how-name]");
  const textEl = section.querySelector<HTMLElement>("[data-how-text]");
  const pills = Array.from(section.querySelectorAll<HTMLElement>("[data-how-pill]"));
  const shots = Array.from(section.querySelectorAll<HTMLElement>("[data-how-shot]"));
  if (items.length < 2 || shots.length < 2) return;
  let current = -1;
  const show = (i: number): void => {
    const next = Math.max(0, Math.min(items.length - 1, i));
    if (next === current) return;
    current = next;
    if (count) count.textContent = `Step ${next + 1} of ${items.length}`;
    if (nameEl) nameEl.textContent = items[next].name;
    if (textEl) textEl.textContent = items[next].text;
    pills.forEach((pill, k) => pill.classList.toggle("is-on", k === next));
    shots.forEach((shot, k) => shot.classList.toggle("is-on", k === next));
  };
  show(0);
  const mm = gsap.matchMedia();
  mm.add("(min-width: 901px) and (prefers-reduced-motion: no-preference)", () => {
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start: "top top",
        end: () => "+=" + window.innerHeight * (items.length - 1),
        pin: pin,
        scrub: 0.4,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => show(Math.round(self.progress * (items.length - 1))),
      },
    });
    tl.to({}, { duration: items.length - 1 });
    return () => {
      gsap.set(pin, { clearProps: "all" });
    };
  });
}

/* ---------- "Try the desk" simulator ---------- */
interface SimStep {
  label: string;
  value: string;
}
interface SimPreset {
  id: string;
  label: string;
  inbound: string;
  steps: SimStep[];
  status: string;
  approveLabel: string;
  approvedStatus: string;
  note: string;
  reply: string | null;
  replyNote: string;
  replySteps?: SimStep[];
  replyStatus?: string;
}

function initSimulator(): void {
  const root = document.querySelector<HTMLElement>("[data-sim]");
  if (!root) return;
  let presets: SimPreset[];
  try {
    presets = JSON.parse(root.dataset.presets || "[]") as SimPreset[];
  } catch {
    return;
  }
  if (presets.length === 0) return;

  const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-sim-preset]"));
  const panel = root.querySelector<HTMLElement>("[data-sim-panel]");
  const inbound = root.querySelector<HTMLElement>("[data-sim-inbound]");
  const stepsEl = root.querySelector<HTMLElement>("[data-sim-steps]");
  const noteEl = root.querySelector<HTMLElement>("[data-sim-note]");
  const replyBox = root.querySelector<HTMLElement>("[data-sim-reply]");
  const replyText = root.querySelector<HTMLElement>("[data-sim-reply-text]");
  const statusEl = root.querySelector<HTMLElement>("[data-sim-status]");
  const approveBtn = root.querySelector<HTMLButtonElement>("[data-sim-approve]");
  const stampSlot = root.querySelector<HTMLElement>("[data-sim-stamp]");
  if (!panel || !inbound || !stepsEl || !noteEl || !replyBox || !replyText || !statusEl || !approveBtn || !stampSlot) return;

  let current = 0;
  let replied = false;
  let approved = false;
  let replyTimer = 0;

  const renderSteps = (items: SimStep[]): void => {
    stepsEl.textContent = "";
    for (const step of items) {
      const row = document.createElement("div");
      row.className = "sim-step";
      const dt = document.createElement("dt");
      dt.textContent = step.label;
      const dd = document.createElement("dd");
      dd.textContent = step.value;
      row.append(dt, dd);
      stepsEl.append(row);
    }
  };

  const render = (allowStamp: boolean): void => {
    const preset = presets[current];
    inbound.textContent = preset.inbound;
    const steps = [...preset.steps];
    if (preset.reply && replied && preset.replySteps) steps.push(...preset.replySteps);
    renderSteps(steps);

    const noteText = preset.reply && replied ? preset.replyNote || preset.note : preset.note;
    noteEl.textContent = noteText;
    noteEl.hidden = noteText.length === 0;

    const showReply = Boolean(preset.reply && replied);
    replyBox.hidden = !showReply;
    if (showReply) replyText.textContent = preset.reply || "";

    let statusText = preset.status;
    let chipClass = "status-chip--wait";
    if (preset.status === "Needs a person") chipClass = "status-chip--person";
    if (preset.reply && replied) {
      statusText = preset.replyStatus || "Draft ready";
    }
    if (approved) {
      statusText = preset.approvedStatus || "Sent by your agency.";
      chipClass = "status-chip--done";
    }
    statusEl.textContent = statusText;
    statusEl.className = `status-chip ${chipClass}`;

    const canApprove = Boolean(preset.approveLabel) && (!preset.reply || replied) && !approved;
    approveBtn.hidden = !canApprove;
    if (preset.approveLabel) approveBtn.textContent = preset.approveLabel;

    if (approved && allowStamp) {
      if (!stampSlot.querySelector(".stamp")) {
        stampSlot.innerHTML = STAMP_HTML;
        stampSlot.classList.remove("is-landed");
        stampLand(stampSlot);
      }
    } else {
      stampSlot.textContent = "";
      stampSlot.classList.remove("is-landed");
    }
  };

  const scheduleReply = (): void => {
    window.clearTimeout(replyTimer);
    const preset = presets[current];
    if (!preset.reply) return;
    if (prefersReducedMotion()) {
      replied = true;
      render(true);
      return;
    }
    replyTimer = window.setTimeout(() => {
      replied = true;
      render(true);
    }, 1900);
  };

  const select = (index: number): void => {
    current = index;
    replied = false;
    approved = false;
    window.clearTimeout(replyTimer);
    tabs.forEach((tab, i) => {
      const selected = i === index;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    const preset = presets[index];
    panel.setAttribute("aria-labelledby", `sim-tab-${preset.id}`);
    render(true);
    scheduleReply();
  };

  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => select(i));
    tab.addEventListener("keydown", (event) => {
      let next = i;
      if (event.key === "ArrowRight") next = (i + 1) % tabs.length;
      else if (event.key === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = tabs.length - 1;
      else return;
      event.preventDefault();
      tabs[next].focus();
      select(next);
    });
  });

  approveBtn.addEventListener("click", () => {
    approved = true;
    render(true);
    approveBtn.focus();
  });

  select(0);
}


/* ---------- Home booking embed: date picker + slots, loaded lazily when near the viewport ---------- */
function initHomeCalendar(): void {
  const root = document.querySelector<HTMLElement>("[data-home-calendar]");
  if (!root) return;
  const mount = root.querySelector<HTMLElement>("[data-datepicker-mount]");
  const slotArea = root.querySelector<HTMLElement>("[data-slot-area]");
  const slotHead = root.querySelector<HTMLElement>("[data-slot-head]");
  const slotSummary = root.querySelector<HTMLElement>("[data-slot-summary]");
  const tzLabel = root.querySelector<HTMLElement>("[data-tz-label]");
  const fallback = root.closest(".home-book-grid")?.querySelector<HTMLElement>("[data-booking-fallback]") ?? null;
  if (!mount || !slotArea || !slotHead || !slotSummary || !tzLabel) return;
  const slotAreaEl: HTMLElement = slotArea;
  const slotHeadEl: HTMLElement = slotHead;
  const slotSummaryEl: HTMLElement = slotSummary;
  const tzLabelEl: HTMLElement = tzLabel;

  let visitorTz = "America/New_York";
  try {
    visitorTz = Intl.DateTimeFormat().resolvedOptions().timeZone || visitorTz;
  } catch {
    /* keep the fallback */
  }
  if (!isValidTimeZone(visitorTz)) visitorTz = "America/New_York";

  const windowDays = BOOKING.windowDays;
  const ownerToday = (): string => dateKeyInTz(Date.now(), BOOKING.ownerTimezone);
  const maxOwnerKey = (): string => addDaysToKey(ownerToday(), windowDays - 1);
  const todayKey = (): string => dateKeyInTz(Date.now(), visitorTz);

  let slots: number[] = [];
  let byDay: Record<string, number[]> = {};
  let counts: Record<string, number> = {};
  let loadedTo = "";
  let selectedDay: string | null = null;
  let loading = true;
  let failed = false;
  let started = false;

  // The hand-booking note stays hidden unless loading fails or takes over 8 seconds.
  let slowTimer = 0;
  const revealFallback = (): void => {
    window.clearTimeout(slowTimer);
    if (fallback) fallback.hidden = false;
  };
  const settleFallback = (): void => {
    window.clearTimeout(slowTimer);
    if (fallback) fallback.hidden = true;
  };
  if (fallback) fallback.hidden = true;

  const picker = createDatePicker(mount, {
    todayKey: todayKey(),
    timeZone: visitorTz,
    loading: true,
    onSelect: (key) => {
      if (key === selectedDay) return;
      selectedDay = key;
      renderSlots(true);
    },
    onNeedRange: (toKey) => {
      if (!loading && !failed) void ensureRange(toKey);
    },
  });

  function renderSlots(animate = false): void {
    slotAreaEl.textContent = "";
    slotHeadEl.hidden = true;
    const message = (text: string): void => {
      const p = document.createElement("p");
      p.className = "loading-line";
      p.textContent = text;
      slotAreaEl.append(p);
    };
    if (loading) {
      message("Checking the calendar...");
      return;
    }
    if (failed) {
      message("We couldn't reach the calendar. Write to info@flowpoint.sbs.");
      return;
    }
    if (!selectedDay) {
      message(slots.length === 0 ? "No open times in this window. Write to info@flowpoint.sbs." : "Pick a date to see open times.");
      return;
    }
    const list = byDay[selectedDay] ?? [];
    if (list.length === 0) {
      message("No open times on this day. Pick another date.");
      return;
    }
    slotHeadEl.hidden = false;
    slotSummaryEl.textContent = `${formatKey(selectedDay, "short")} · ${list.length} open`;
    tzLabelEl.textContent = tzDisplay(visitorTz);
    const wrap = document.createElement("div");
    wrap.className = "slot-list";
    wrap.setAttribute("role", "group");
    wrap.setAttribute("aria-label", `Open times on ${formatKey(selectedDay, "long")}`);
    for (const startSec of list) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "slot-btn";
      btn.textContent = formatTime(startSec * 1000, visitorTz);
      wrap.append(btn);
    }
    slotAreaEl.append(wrap);
    if (animate && !prefersReducedMotion()) {
      slotAreaEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: "ease-out" });
    }
  }

  // Availability comes only from /api/availability, one range at a time (31 days max).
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
      loading = false;
      failed = false;
      byDay = slotsByDay(slots, visitorTz);
      counts = countSlotsByDay(slots, visitorTz);
      settleFallback();
      picker.update({ loading: false, counts, todayKey: todayKey(), maxKey: addDaysToKey(todayKey(), windowDays + 1) });
      renderSlots();
      return true;
    } catch {
      loading = false;
      failed = true;
      picker.update({ loading: false });
      revealFallback();
      renderSlots();
      return false;
    }
  };

  function ensureRange(targetKey: string): Promise<void> {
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
  }

  const load = (): void => {
    if (started) return;
    started = true;
    slowTimer = window.setTimeout(revealFallback, 8000);
    picker.update({ loading: true });
    renderSlots();
    void ensureRange(maxOwnerKey());
  };

  // Lazy-load: only fetch when the calendar is near the viewport.
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        observer.disconnect();
        load();
      }
    },
    { rootMargin: "300px" },
  );
  observer.observe(root);
}

function start(): void {
  initHeroTitle();
  initHowStory();
  initLiveDesk();
  initSimulator();
  initHomeCalendar();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", start);
} else {
  start();
}

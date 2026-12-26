import { BOOKING } from "../content/site.ts";
import { DUR, EASE, SplitText, gsap, prefersReducedMotion, stampLand } from "./motion.ts";

const STAMP_HTML =
  '<span class="stamp stamp--size-sm" role="img" aria-label="Approved"><svg viewBox="0 0 260 120" aria-hidden="true" focusable="false"><use href="#stamp-mark"></use></svg></span>';

/* ---------- Hero title ---------- */
function initHeroTitle(): void {
  const title = document.querySelector<HTMLElement>("[data-hero-title]");
  if (!title || prefersReducedMotion()) return;
  const run = (): void => {
    const split = SplitText.create(title, { type: "words", wordsClass: "split-word" });
    gsap.from(split.words, {
      autoAlpha: 0,
      y: 26,
      duration: DUR[4],
      stagger: 0.035,
      ease: EASE.out,
      clearProps: "transform,opacity,visibility",
    });
  };
  if (document.fonts?.ready) {
    document.fonts.ready.then(run).catch(run);
  } else {
    run();
  }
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
    if (lane === 2) {
      strong.textContent = "Approved by a person";
      span.textContent = card.subject;
    } else if (lane === 1) {
      strong.textContent = card.source;
      span.textContent = "Coverage question routed to a person";
    } else {
      strong.textContent = card.source;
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
  if (prefersReducedMotion()) return;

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

/* ---------- How it works: pinned scroll story on desktop, stacked on mobile ---------- */
function initHowStory(): void {
  const section = document.querySelector<HTMLElement>("[data-how-story]");
  const pin = section?.querySelector<HTMLElement>("[data-how-pin]");
  const steps = section ? Array.from(section.querySelectorAll<HTMLElement>("[data-how-step]")) : [];
  if (!section || !pin || steps.length < 2) return;
  const mm = gsap.matchMedia();
  mm.add("(min-width: 901px) and (prefers-reduced-motion: no-preference)", () => {
    section.classList.add("is-story");
    steps.forEach((step, i) => gsap.set(step, { autoAlpha: i === 0 ? 1 : 0, y: i === 0 ? 0 : 16 }));
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start: "top top",
        end: () => "+=" + window.innerHeight * (steps.length - 1),
        pin: pin,
        scrub: 0.4,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      },
    });
    steps.forEach((step, i) => {
      if (i === 0) return;
      tl.to(steps[i - 1], { autoAlpha: 0, y: -16, duration: 0.4 }, i - 1)
        .fromTo(step, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.4 }, i - 1 + 0.15);
    });
    return () => {
      section.classList.remove("is-story");
      gsap.set(steps, { clearProps: "all" });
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


/* ---------- Home booking embed: slots load lazily when the calendar scrolls into view ---------- */
function initHomeCalendar(): void {
  const root = document.querySelector<HTMLElement>("[data-home-calendar]");
  if (!root) return;
  const slotArea = root.querySelector<HTMLElement>("[data-slot-area]");
  const weekStrip = root.querySelector<HTMLElement>("[data-week-strip]");
  const weekLabel = root.querySelector<HTMLElement>("[data-week-label]");
  const fallback = document.querySelector<HTMLElement>("[data-booking-fallback]");
  if (!slotArea || !weekStrip || !weekLabel) return;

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

  let loaded = false;
  let slots: number[] = [];
  let visitorTz = "UTC";
  try {
    visitorTz = Intl.DateTimeFormat().resolvedOptions().timeZone || "America/New_York";
  } catch {
    /* keep UTC */
  }

  const fmt = (sec: number, opts: Intl.DateTimeFormatOptions): string =>
    new Intl.DateTimeFormat("en-US", { ...opts, timeZone: visitorTz }).format(new Date(sec * 1000));

  const renderSlots = (dayKey: string): void => {
    const list = slots.filter((s) => new Intl.DateTimeFormat("en-CA", { timeZone: visitorTz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(s * 1000)) === dayKey);
    slotArea.textContent = "";
    if (list.length === 0) {
      const p = document.createElement("p");
      p.className = "loading-line";
      p.textContent = "No open times on this day. Try the next week.";
      slotArea.append(p);
      return;
    }
    const wrap = document.createElement("div");
    wrap.className = "slot-list";
    for (const startSec of list) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "slot-btn";
      btn.textContent = fmt(startSec, { hour: "numeric", minute: "2-digit" });
      wrap.append(btn);
    }
    slotArea.append(wrap);
  };

  const load = async (): Promise<void> => {
    if (loaded) return;
    loaded = true;
    slowTimer = window.setTimeout(revealFallback, 8000);
    try {
      const now = new Date();
      const dayKey = (d: Date): string =>
        new Intl.DateTimeFormat("en-CA", { timeZone: BOOKING.ownerTimezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
      const from = dayKey(now);
      const toD = new Date(now.getTime() + (BOOKING.windowDays - 1) * 86400000);
      const to = dayKey(toD);
      const res = await fetch(`/api/availability?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`, {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { slots?: string[] };
      slots = (data.slots ?? [])
        .map((iso) => Math.floor(Date.parse(iso) / 1000))
        .filter((n) => Number.isFinite(n))
        .sort((a, b) => a - b);
      settleFallback();
      if (slots.length === 0) {
        weekLabel.textContent = "Calendar";
        const p = document.createElement("p");
        p.className = "loading-line";
        p.textContent = "No open times in this window. Write to info@flowpoint.sbs.";
        slotArea.textContent = "";
        slotArea.append(p);
        return;
      }
      // Show the first five open days, grouped.
      weekLabel.textContent = `Times in ${visitorTz}`;
      const days = new Map<string, number[]>();
      for (const s of slots) {
        const key = new Intl.DateTimeFormat("en-CA", { timeZone: visitorTz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(s * 1000));
        const list = days.get(key) ?? [];
        list.push(s);
        days.set(key, list);
      }
      const entries = Array.from(days.entries()).slice(0, 5);
      let firstKey = entries[0][0];
      for (const [key, list] of entries) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "day-chip";
        btn.setAttribute("aria-pressed", String(key === firstKey));
        const strong = document.createElement("strong");
        strong.textContent = fmt(Number(new Date(`${key}T12:00:00Z`).getTime() / 1000), { month: "short", day: "numeric" });
        const count = document.createElement("span");
        count.className = "day-count";
        count.textContent = `${list.length} open`;
        btn.append(strong, count);
        btn.addEventListener("click", () => {
          firstKey = key;
          root.querySelectorAll<HTMLButtonElement>(".day-chip").forEach((chip) => chip.setAttribute("aria-pressed", "false"));
          btn.setAttribute("aria-pressed", "true");
          renderSlots(key);
        });
        weekStrip.append(btn);
      }
      renderSlots(firstKey);
    } catch {
      revealFallback();
      weekLabel.textContent = "Calendar";
      const p = document.createElement("p");
      p.className = "loading-line";
      p.textContent = "We couldn't reach the calendar. Write to info@flowpoint.sbs.";
      slotArea.textContent = "";
      slotArea.append(p);
    }
  };

  // Lazy-load: only fetch when the calendar is near the viewport.
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        observer.disconnect();
        void load();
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

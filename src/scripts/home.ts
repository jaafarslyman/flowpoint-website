import { DUR, EASE, ScrollTrigger, SplitText, gsap, prefersReducedMotion, stampLand } from "./motion.ts";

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

/* ---------- Live desk simulation ---------- */
interface DeskItem {
  source: string;
  subject: string;
  lane: 0 | 1 | 2;
  urgent?: boolean;
  result: "done" | "person";
  approved?: boolean;
}

const DESK_ITEMS: DeskItem[] = [
  {
    source: "R. Alvarez, Northgate Mechanical",
    subject: "Certificate for Harbor Point Builders, need it by five",
    lane: 0,
    urgent: true,
    result: "done",
    approved: true,
  },
  {
    source: "Harbor Point Builders",
    subject: "Additional insured wording for the Northgate job",
    lane: 0,
    result: "done",
    approved: false,
  },
  {
    source: "Dana at Kestrel Roofing",
    subject: "Does our policy cover rented scaffolding on site?",
    lane: 1,
    result: "person",
  },
  {
    source: "M. Okafor, Loomis Fabrication",
    subject: "Need a cert for the new job ASAP",
    lane: 0,
    urgent: true,
    result: "done",
    approved: true,
  },
  {
    source: "P. Singh, Cedar & Stone",
    subject: "Is the trailer covered while it is parked overnight?",
    lane: 1,
    result: "person",
  },
  {
    source: "L. Grant, Alder Interiors",
    subject: "Billing question on the renewal invoice",
    lane: 2,
    result: "person",
  },
];

const STATIC_FEED: { lane: number; source: string; subject: string; cls: string }[] = [
  { lane: 0, source: "R. Alvarez, Northgate Mechanical", subject: "Certificate for Harbor Point Builders", cls: "feed-item--urgent" },
  { lane: 1, source: "Harbor Point Builders", subject: "Additional insured wording", cls: "" },
  { lane: 2, source: "Dana at Kestrel Roofing", subject: "Scaffolding coverage question", cls: "feed-item--person" },
  { lane: 3, source: "Approved by a person", subject: "Certificate sent by your agency", cls: "feed-item--done" },
];

function initLiveDesk(): void {
  const desk = document.querySelector<HTMLElement>("[data-desk]");
  if (!desk) return;
  const lanes = Array.from(desk.querySelectorAll<HTMLElement>("[data-lane-items]"));
  if (lanes.length < 4) return;
  const pauseBtn = desk.querySelector<HTMLButtonElement>("[data-desk-pause]");
  const announce = desk.querySelector<HTMLElement>("[data-desk-announce]");
  if (lanes.length === 0) return;

  if (prefersReducedMotion()) {
    if (pauseBtn) pauseBtn.hidden = true;
    for (const item of STATIC_FEED) {
      const node = document.createElement("div");
      node.className = `feed-item ${item.cls}`;
      const strong = document.createElement("strong");
      strong.textContent = item.source;
      const span = document.createElement("span");
      span.textContent = item.subject;
      node.append(strong, span);
      lanes[item.lane].append(node);
    }
    return;
  }

  const makeItem = (item: DeskItem, done = false): HTMLElement => {
    const node = document.createElement("div");
    node.className = "feed-item";
    if (done) node.classList.add("feed-item--done");
    else if (item.urgent) node.classList.add("feed-item--urgent");
    else if (item.result === "person") node.classList.add("feed-item--person");
    const strong = document.createElement("strong");
    strong.textContent = done ? (item.approved ? "Approved by a person" : "Done") : item.source;
    const span = document.createElement("span");
    span.textContent = done ? `${item.subject.slice(0, 34)}${item.subject.length > 34 ? "..." : ""} — sent by your agency` : item.subject;
    node.append(strong, span);
    return node;
  };

  const trimLane = (index: number): void => {
    while (lanes[index].children.length > 3) {
      lanes[index].firstElementChild?.remove();
    }
  };

  const arrive = (item: DeskItem): void => {
    const node = makeItem(item);
    lanes[item.lane].append(node);
    trimLane(item.lane);
    gsap.fromTo(node, { x: -18, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: DUR[3], ease: EASE.out });
  };

  const resolve = (item: DeskItem): void => {
    if (item.result !== "done") return;
    const done = makeItem(item, true);
    lanes[3].append(done);
    trimLane(3);
    gsap.fromTo(done, { y: -8, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: DUR[3], ease: EASE.out });
    const original = lanes[item.lane].children[0];
    if (original) {
      gsap.to(original, {
        autoAlpha: 0,
        duration: DUR[2],
        onComplete: () => original.remove(),
      });
    }
    if (announce) {
      announce.textContent = item.approved
        ? "Sample feed: one certificate request approved by a person and sent."
        : "Sample feed: one item resolved.";
    }
  };

  const tl = gsap.timeline({ repeat: -1, paused: false });
  for (const item of DESK_ITEMS) {
    tl.call(() => arrive(item));
    tl.to({}, { duration: 1.15 });
    if (item.result === "done") {
      tl.call(() => resolve(item));
      tl.to({}, { duration: 1.05 });
    } else {
      tl.to({}, { duration: 0.7 });
    }
  }

  if (pauseBtn) {
    pauseBtn.addEventListener("click", () => {
      const isPaused = tl.paused();
      if (isPaused) {
        tl.play();
        pauseBtn.textContent = "Pause";
        pauseBtn.setAttribute("aria-pressed", "false");
        if (announce) announce.textContent = "Sample feed resumed.";
      } else {
        tl.pause();
        pauseBtn.textContent = "Resume";
        pauseBtn.setAttribute("aria-pressed", "true");
        if (announce) announce.textContent = "Sample feed paused.";
      }
    });
  }
}

/* ---------- Pinned 4:45 p.m. story ---------- */
function initStory(): void {
  const story = document.querySelector<HTMLElement>(".story");
  const wrap = story?.querySelector<HTMLElement>(".story-wrap");
  const beats = story ? Array.from(story.querySelectorAll<HTMLElement>(".beat")) : [];
  const bar = story?.querySelector<HTMLElement>("[data-story-bar]");
  const stampBox = story?.querySelector<HTMLElement>("[data-story-stamp]");
  const stampEl = stampBox?.querySelector<HTMLElement>(".stamp");
  if (!story || !wrap || beats.length === 0 || !bar || !stampBox || !stampEl) return;

  const mm = gsap.matchMedia();
  mm.add("(min-width: 900px) and (prefers-reduced-motion: no-preference)", () => {
    story.classList.add("is-enhanced");
    stampBox.classList.remove("is-landed");
    gsap.set(beats.slice(1), { autoAlpha: 0, y: 26 });
    gsap.set(stampEl, { autoAlpha: 0 });
    gsap.set(bar, { scaleX: 0, transformOrigin: "0 50%" });

    const tl = gsap.timeline({
      defaults: { ease: EASE.inOut },
      scrollTrigger: {
        trigger: wrap,
        start: "top top",
        end: "+=420%",
        scrub: 0.6,
        pin: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      },
    });

    const hold = 1.15;
    const trans = 0.45;
    let t = 0;
    beats.forEach((beat, i) => {
      if (i === 0) {
        tl.set(beat, { autoAlpha: 1, y: 0 }, 0);
      } else {
        tl.to(beats[i - 1], { autoAlpha: 0, y: -22, duration: trans }, t);
        tl.to(beat, { autoAlpha: 1, y: 0, duration: trans }, t + 0.15);
      }
      t += hold;
    });
    tl.to(bar, { scaleX: 1, duration: t, ease: "none" }, 0);
    tl.fromTo(
      stampEl,
      { autoAlpha: 0, scale: 2, rotate: -16 },
      {
        autoAlpha: 1,
        scale: 1,
        rotate: -6,
        duration: 0.55,
        ease: "back.out(1.7)",
        onStart: () => {
          stampEl.classList.add("is-landing");
        },
        onComplete: () => {
          stampEl.classList.remove("is-landing");
          stampBox.classList.add("is-landed");
        },
      },
      t - hold + 0.35,
    );

    return () => {
      story.classList.remove("is-enhanced");
      stampBox.classList.remove("is-landed");
    };
  });

  if (document.fonts?.ready) {
    document.fonts.ready.then(() => ScrollTrigger.refresh()).catch(() => undefined);
  }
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

/* ---------- Mini workload calculator ---------- */
function initCalculator(): void {
  const root = document.querySelector<HTMLElement>("[data-calc]");
  if (!root) return;
  const requestsEl = root.querySelector<HTMLInputElement>("[data-calc-requests]");
  const minutesEl = root.querySelector<HTMLInputElement>("[data-calc-minutes]");
  const rateEl = root.querySelector<HTMLInputElement>("[data-calc-rate]");
  const hoursEl = root.querySelector<HTMLElement>("[data-calc-hours]");
  const costEl = root.querySelector<HTMLElement>("[data-calc-cost]");
  if (!requestsEl || !minutesEl || !rateEl || !hoursEl || !costEl) return;

  const clamp = (value: number, min: number, max: number): number =>
    Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;

  const update = (): void => {
    const requests = clamp(Number(requestsEl.value), 0, 5000);
    const minutes = clamp(Number(minutesEl.value), 0, 600);
    const rate = clamp(Number(rateEl.value), 0, 1000);
    const hours = (requests * minutes) / 60;
    const cost = hours * rate * 4.33;
    hoursEl.textContent = `${hours.toLocaleString("en-US", { maximumFractionDigits: 1, minimumFractionDigits: 0 })} h`;
    costEl.textContent = cost.toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 2,
      minimumFractionDigits: 2,
    });
  };

  [requestsEl, minutesEl, rateEl].forEach((input) => input.addEventListener("input", update));
  update();
}

function start(): void {
  initHeroTitle();
  initLiveDesk();
  initStory();
  initSimulator();
  initCalculator();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", start);
} else {
  start();
}

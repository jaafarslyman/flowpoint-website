import { BOOKING, CONTACT_EMAIL, NAV_ITEMS, TOOL_URL } from "../content/site.ts";
import { DUR, EASE, ScrollTrigger, gsap, prefersReducedMotion } from "./motion.ts";

// Mobile menu
function initMenu(): void {
  const toggle = document.querySelector<HTMLButtonElement>("[data-menu-toggle]");
  const menu = document.querySelector<HTMLElement>("[data-mobile-menu]");
  if (!toggle || !menu) return;
  const openLabel = toggle.querySelector<HTMLElement>(".menu-toggle-open");
  const closeLabel = toggle.querySelector<HTMLElement>(".menu-toggle-close");

  const setOpen = (open: boolean): void => {
    toggle.setAttribute("aria-expanded", String(open));
    menu.hidden = !open;
    document.body.classList.toggle("menu-open", open);
    if (openLabel) openLabel.hidden = open;
    if (closeLabel) closeLabel.hidden = !open;
    if (open) {
      const first = menu.querySelector<HTMLElement>("a, button");
      first?.focus();
    }
  };

  toggle.addEventListener("click", () => {
    const isOpen = toggle.getAttribute("aria-expanded") === "true";
    setOpen(!isOpen);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      setOpen(false);
      toggle.focus();
    }
  });

  menu.querySelectorAll<HTMLAnchorElement>("a").forEach((link) => {
    link.addEventListener("click", () => setOpen(false));
  });

  window.matchMedia("(min-width: 961px)").addEventListener("change", (event) => {
    if (event.matches) setOpen(false);
  });

  window.addEventListener("pagehide", () => {
    document.body.classList.remove("menu-open");
  });
}

// Command palette
interface PaletteEntry {
  label: string;
  href: string;
  kind: string;
}

function initPalette(): void {
  const backdrop = document.querySelector<HTMLElement>("[data-palette-backdrop]");
  const input = document.querySelector<HTMLInputElement>("[data-palette-input]");
  const list = document.querySelector<HTMLElement>("[data-palette-list]");
  const empty = document.querySelector<HTMLElement>("[data-palette-empty]");
  if (!backdrop || !input || !list) return;

  const entries: PaletteEntry[] = [
    ...NAV_ITEMS.map((n) => ({ label: n.label, href: n.href, kind: "Page" })),
    { label: "Home", href: "/", kind: "Page" },
    { label: "Workload check", href: "/workload-check/", kind: "Page" },
    { label: "Measure your workload (free)", href: TOOL_URL, kind: "Action" },
    { label: "Book a call", href: "/book/", kind: "Action" },
    { label: "Contact", href: "/contact/", kind: "Page" },
    { label: "FAQ", href: "/faq/", kind: "Page" },
    { label: "Privacy", href: "/privacy/", kind: "Page" },
    { label: "Terms", href: "/terms/", kind: "Page" },
    { label: "Unsubscribe", href: "/unsubscribe/", kind: "Page" },
    { label: "Colophon", href: "/colophon/", kind: "Page" },
    { label: "Write to FlowPoint", href: `mailto:${CONTACT_EMAIL}`, kind: "Action" },
  ];

  let filtered = entries;
  let active = 0;
  let lastFocus: HTMLElement | null = null;

  const render = (): void => {
    list.textContent = "";
    filtered.forEach((entry, i) => {
      const li = document.createElement("li");
      li.className = "palette-item";
      li.setAttribute("role", "option");
      li.id = `palette-option-${i}`;
      li.setAttribute("aria-selected", String(i === active));
      const label = document.createElement("span");
      label.textContent = entry.label;
      const kind = document.createElement("span");
      kind.className = "palette-kind";
      kind.textContent = entry.kind;
      li.append(label, kind);
      li.addEventListener("mouseenter", () => {
        active = i;
        updateSelection();
      });
      li.addEventListener("click", () => go(i));
      list.append(li);
    });
    if (empty) empty.hidden = filtered.length > 0;
  };

  const updateSelection = (): void => {
    list.querySelectorAll<HTMLElement>(".palette-item").forEach((node, i) => {
      node.setAttribute("aria-selected", String(i === active));
    });
    const current = list.querySelector<HTMLElement>(`#palette-option-${active}`);
    if (current) {
      input.setAttribute("aria-activedescendant", current.id);
      current.scrollIntoView({ block: "nearest" });
    }
  };

  const go = (index: number): void => {
    const entry = filtered[index];
    if (!entry) return;
    close(false);
    if (entry.href.startsWith("mailto:")) {
      window.location.href = entry.href;
    } else if (/^https?:\/\//.test(entry.href)) {
      window.location.href = entry.href;
    } else {
      window.location.href = entry.href;
    }
  };

  const filter = (): void => {
    const q = input.value.trim().toLowerCase();
    filtered = q
      ? entries.filter((e) => `${e.label} ${e.kind}`.toLowerCase().includes(q))
      : entries;
    active = 0;
    render();
    updateSelection();
  };

  const open = (): void => {
    lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    backdrop.hidden = false;
    input.value = "";
    filter();
    window.setTimeout(() => input.focus(), 0);
  };

  const close = (restoreFocus = true): void => {
    backdrop.hidden = true;
    if (restoreFocus) lastFocus?.focus();
  };

  document.querySelectorAll<HTMLElement>("[data-palette-open]").forEach((btn) => {
    btn.addEventListener("click", open);
  });

  input.addEventListener("input", filter);
  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (filtered.length > 0) {
        active = (active + 1) % filtered.length;
        updateSelection();
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (filtered.length > 0) {
        active = (active - 1 + filtered.length) % filtered.length;
        updateSelection();
      }
    } else if (event.key === "Enter") {
      event.preventDefault();
      go(active);
    } else if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  });

  backdrop.addEventListener("mousedown", (event) => {
    if (event.target === backdrop) close();
  });

  document.addEventListener("keydown", (event) => {
    const target = event.target as HTMLElement | null;
    const typing =
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement ||
      Boolean(target?.isContentEditable);
    const isPaletteOpen = !backdrop.hidden;
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (isPaletteOpen) close();
      else open();
    } else if (event.key === "/" && !typing && !isPaletteOpen && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      open();
    } else if (event.key === "Escape" && isPaletteOpen) {
      close();
    }
  });
}

// Scroll progress hairline
function initProgress(): void {
  const bar = document.querySelector<HTMLElement>("[data-progress]");
  if (!bar) return;
  let ticking = false;
  const update = (): void => {
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    bar.style.transform = `scaleX(${ratio})`;
    ticking = false;
  };
  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    },
    { passive: true },
  );
  window.addEventListener("resize", update);
  update();
}

// Desk clock in the footer
function initDeskClock(): void {
  const clock = document.querySelector<HTMLElement>("[data-desk-clock]");
  if (!clock) return;
  const timeEl = clock.querySelector<HTMLElement>("[data-clock-time]");
  const stateEl = clock.querySelector<HTMLElement>("[data-clock-state]");
  const dot = clock.querySelector<HTMLElement>("[data-clock-dot]");
  const ownerTz = clock.dataset.ownerTz || BOOKING.ownerTimezone;
  const openTime = clock.dataset.open || BOOKING.openTime;
  const closeTime = clock.dataset.close || BOOKING.closeTime;
  const days = (clock.dataset.days || BOOKING.workingDays.join(","))
    .split(",")
    .map((d) => Number(d.trim()));

  const toMinutes = (value: string): number => {
    const [h, m] = value.split(":").map(Number);
    return h * 60 + (m || 0);
  };

  const update = (): void => {
    const now = new Date();
    if (timeEl) {
      timeEl.textContent = new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        minute: "2-digit",
      }).format(now);
      timeEl.setAttribute("datetime", now.toISOString());
    }
    try {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: ownerTz,
        hourCycle: "h23",
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
      }).formatToParts(now);
      const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
      const dayMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      const weekday = dayMap[get("weekday")] ?? 0;
      const minutes = (Number(get("hour")) % 24) * 60 + Number(get("minute"));
      const open = days.includes(weekday) && minutes >= toMinutes(openTime) && minutes < toMinutes(closeTime);
      if (stateEl) stateEl.textContent = open ? "Open now" : "Closed now";
      if (dot) dot.classList.toggle("is-open", open);
    } catch {
      if (stateEl) stateEl.textContent = "Closed now";
    }
  };
  update();
  window.setInterval(update, 15000);
}

// Section index in the right margin (desktop only)
function initSectionIndex(): void {
  const sections = Array.from(document.querySelectorAll<HTMLElement>("main [data-section]"));
  if (sections.length < 3) return;
  const nav = document.createElement("nav");
  nav.className = "section-index";
  nav.setAttribute("aria-label", "On this page");
  const links: HTMLAnchorElement[] = [];
  sections.forEach((section, i) => {
    if (!section.id) section.id = `section-${i + 1}`;
    const label = section.dataset.indexLabel || section.id;
    const a = document.createElement("a");
    a.href = `#${section.id}`;
    a.textContent = label;
    a.dataset.forSection = section.id;
    nav.append(a);
    links.push(a);
  });
  document.body.append(nav);

  const setActive = (id: string): void => {
    links.forEach((a) => a.classList.toggle("is-active", a.dataset.forSection === id));
    const section = document.getElementById(id);
    const onInk =
      Boolean(section?.classList.contains("section--ink")) ||
      Boolean(section?.classList.contains("hero")) ||
      Boolean(section?.classList.contains("final-cta"));
    nav.classList.toggle("section-index--on-ink", onInk);
  };

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible?.target instanceof HTMLElement && visible.target.id) setActive(visible.target.id);
    },
    { rootMargin: "-35% 0px -50% 0px", threshold: [0, 0.2, 0.6] },
  );
  sections.forEach((s) => observer.observe(s));
  setActive(sections[0].id);
}

// Magnetic primary CTA on fine pointers. Transform only; disabled for reduced motion.
function initMagnetic(): void {
  if (prefersReducedMotion()) return;
  const mm = gsap.matchMedia();
  mm.add("(hover: hover) and (pointer: fine)", () => {
    const buttons = gsap.utils.toArray<HTMLElement>(".magnetic");
    const cleanups: (() => void)[] = [];
    buttons.forEach((btn) => {
      const xTo = gsap.quickTo(btn, "x", { duration: DUR[3], ease: EASE.out });
      const yTo = gsap.quickTo(btn, "y", { duration: DUR[3], ease: EASE.out });
      const move = (event: MouseEvent): void => {
        const rect = btn.getBoundingClientRect();
        const relX = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
        const relY = (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
        xTo(Math.max(-1, Math.min(1, relX)) * 5);
        yTo(Math.max(-1, Math.min(1, relY)) * 4);
      };
      const leave = (): void => {
        xTo(0);
        yTo(0);
      };
      btn.addEventListener("mousemove", move);
      btn.addEventListener("mouseleave", leave);
      btn.addEventListener("blur", leave);
      cleanups.push(() => {
        btn.removeEventListener("mousemove", move);
        btn.removeEventListener("mouseleave", leave);
        btn.removeEventListener("blur", leave);
      });
    });
    return () => cleanups.forEach((fn) => fn());
  });
}

// Set the form start time for the minimum-time-to-submit check.
function initStartedAt(): void {
  const inputs = document.querySelectorAll<HTMLInputElement>("[data-started-at]");
  const started = String(Date.now());
  inputs.forEach((input) => {
    input.value = started;
  });
}

// Kill ScrollTriggers on page exit (route change) and clean up View Transition hooks.
function initCleanup(): void {
  window.addEventListener("pagehide", () => {
    ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
  });
}

function start(): void {
  initMenu();
  initPalette();
  initProgress();
  initDeskClock();
  initSectionIndex();
  initMagnetic();
  initStartedAt();
  initCleanup();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", start);
} else {
  start();
}

import { CONTACT_EMAIL, NAV_ITEMS, TOOL_URL } from "../content/site.ts";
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

  const closeBtn = menu.querySelector<HTMLButtonElement>("[data-menu-close]");
  closeBtn?.addEventListener("click", () => {
    setOpen(false);
    toggle.focus();
  });

  document.addEventListener("keydown", (event) => {
    if (toggle.getAttribute("aria-expanded") !== "true") return;
    if (event.key === "Escape") {
      setOpen(false);
      toggle.focus();
      return;
    }
    if (event.key !== "Tab") return;
    // Trap focus inside the menu and the toggle while the menu is open.
    const focusables = [
      toggle,
      ...Array.from(menu.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")),
    ];
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement as HTMLElement | null;
    if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  });

  menu.querySelectorAll<HTMLAnchorElement>("a").forEach((link) => {
    link.addEventListener("click", () => setOpen(false));
  });
  menu.querySelectorAll<HTMLButtonElement>("button:not([data-menu-close])").forEach((btn) => {
    if (!btn.matches("[data-palette-open]")) btn.addEventListener("click", () => setOpen(false));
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
    const menuToggle = document.querySelector<HTMLButtonElement>("[data-menu-toggle]");
    if (menuToggle?.getAttribute("aria-expanded") === "true") menuToggle.click();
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

// Slim sticky bottom bar on mobile: appears after the hero scrolls away and never
// covers a form field or the workload tool.
function initMobileCta(): void {
  const bar = document.querySelector<HTMLElement>("[data-mobile-cta]");
  if (!bar) return;
  bar.hidden = false;
  const hero = document.querySelector<HTMLElement>(".hero, .page-hero");
  const guards = Array.from(
    document.querySelectorAll<HTMLElement>("[data-workload], .booking-section, form, .workload-tool"),
  );
  let heroGone = false;
  let guardVisible = false;

  const paint = (): void => {
    bar.classList.toggle("is-visible", heroGone && !guardVisible);
  };

  const checkGuards = (): void => {
    guardVisible = guards.some((node) => {
      if (node.closest("[data-mobile-cta]")) return false;
      if (node.hasAttribute("hidden")) return false;
      const rect = node.getBoundingClientRect();
      return rect.top < window.innerHeight && rect.bottom > 0;
    });
    paint();
  };

  if (hero) {
    const observer = new IntersectionObserver(
      (entries) => {
        heroGone = !entries[0]?.isIntersecting;
        paint();
      },
      { threshold: 0 },
    );
    observer.observe(hero);
  } else {
    heroGone = window.scrollY > 200;
  }
  window.addEventListener("scroll", checkGuards, { passive: true });
  window.addEventListener("resize", paint);
  checkGuards();
  paint();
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

// Gentle reveal on scroll: translate 16px + fade. Off for prefers-reduced-motion.
function initReveal(): void {
  if (prefersReducedMotion()) return;
  // Phones keep the static layout: no ScrollTrigger instances on small screens.
  if (window.matchMedia("(max-width: 900px)").matches) return;
  const nodes = gsap.utils.toArray<HTMLElement>("[data-reveal], .rule-item, .package-block, .trust-note, .faq-aside, .contact-aside, .about-slip, .workload-note");
  if (nodes.length === 0) return;
  nodes.forEach((node) => {
    gsap.fromTo(
      node,
      { autoAlpha: 0, y: 16 },
      {
        autoAlpha: 1,
        y: 0,
        duration: DUR[4],
        ease: EASE.out,
        clearProps: "transform,opacity,visibility",
        scrollTrigger: { trigger: node, start: "top 88%", once: true },
      },
    );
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

// FAQ accordion: H3 > button[aria-expanded][aria-controls] > region. Works without JS only by
// showing the closed panels; the first panel is open in the static HTML.
function initFaq(): void {
  document.addEventListener("click", (event) => {
    const target = event.target as HTMLElement | null;
    const btn = target?.closest<HTMLButtonElement>("button.faq-q");
    if (!btn) return;
    const panel = document.getElementById(btn.getAttribute("aria-controls") || "");
    if (!panel) return;
    const open = btn.getAttribute("aria-expanded") === "true";
    btn.setAttribute("aria-expanded", String(!open));
    panel.hidden = open;
  });
}

// "See the desk run" video: native controls, no autoplay, no loop. Sources load with
// metadata when the section nears the viewport. A large centered play button covers the
// poster before the first play. Keyboard on the video: Space toggles, Left/Right seek 5 s,
// M mutes.
type ConnectionLike = { saveData?: boolean; effectiveType?: string };
export function networkCalm(): boolean {
  const conn = (navigator as Navigator & { connection?: ConnectionLike }).connection;
  if (!conn) return false;
  return Boolean(conn.saveData) || /(^|-)2g$/.test(conn.effectiveType ?? "");
}

function initDemoVideo(): void {
  const root = document.querySelector<HTMLElement>("[data-video-root]");
  if (!root) return;
  const video = root.querySelector<HTMLVideoElement>("[data-demo-video]");
  const button = root.querySelector<HTMLButtonElement>("[data-video-play]");
  if (!video || !button) return;
  let loaded = false;
  const load = (): void => {
    if (loaded) return;
    loaded = true;
    // Chrome ignores the media attribute on a <source> inside <video>, so pick the cut
    // here: phones get the 720p file, wider screens get 1080p (WebM first).
    const small = window.matchMedia("(max-width: 720px)").matches;
    video.querySelectorAll<HTMLSourceElement>("source[data-src]").forEach((source) => {
      const isMobile = source.hasAttribute("data-mobile");
      if (small !== isMobile) return;
      if (source.dataset.src) source.src = source.dataset.src;
    });
    video.load();
  };
  const sync = (): void => {
    const playing = !video.paused && !video.ended;
    root.classList.toggle("is-playing", playing);
    // The overlay covers the poster only before the first play.
    button.hidden = playing || video.currentTime > 0;
  };
  const toggle = (): void => {
    if (video.paused) {
      load();
      video.play().then(sync).catch(sync);
    } else {
      video.pause();
    }
  };
  button.addEventListener("click", toggle);
  video.addEventListener("play", sync);
  video.addEventListener("playing", sync);
  video.addEventListener("pause", sync);
  video.addEventListener("ended", sync);
  video.addEventListener("seeked", sync);
  video.addEventListener("keydown", (event) => {
    if (event.key === " " || event.key.toLowerCase() === "k") {
      event.preventDefault();
      toggle();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      video.currentTime = Math.min(video.duration || Infinity, video.currentTime + 5);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      video.currentTime = Math.max(0, video.currentTime - 5);
    } else if (event.key.toLowerCase() === "m") {
      event.preventDefault();
      video.muted = !video.muted;
    }
  });
  // Fetch metadata only when the section nears the viewport.
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        load();
      }
    },
    { rootMargin: "300px 0px" },
  );
  observer.observe(root);
  sync();
}

// 3D stamp press: lazy chunk, only near the viewport on capable devices.
function initStamp3D(): void {
  const hosts = Array.from(document.querySelectorAll<HTMLElement>("[data-stamp3d]"));
  if (hosts.length === 0) return;
  const markStatic = (): void =>
    hosts.forEach((host) => (host.closest(".stamp3d-wrap") ?? host).classList.add("is-static"));
  if (prefersReducedMotion() || networkCalm()) {
    markStatic();
    return;
  }
  let capable = false;
  try {
    const probe = document.createElement("canvas");
    capable = Boolean(probe.getContext("webgl2"));
  } catch {
    capable = false;
  }
  if (!capable) {
    markStatic();
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const host = entry.target as HTMLElement;
        observer.unobserve(host);
        import("./stamp3d.ts")
          .then((mod) => mod.mountStamp3D(host))
          .catch(() => host.classList.add("is-static"));
      }
    },
    { rootMargin: "350px 0px" },
  );
  hosts.forEach((host) => observer.observe(host));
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
  initMobileCta();
  initMagnetic();
  initStartedAt();
  initReveal();
  initFaq();
  initDemoVideo();
  initStamp3D();
  initCleanup();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", start);
} else {
  start();
}

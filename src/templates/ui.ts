import {
  CONTACT_EMAIL,
  DESK_HOURS,
  DISCLAIMER,
  FOOTER_COLUMNS,
  LEGAL_ENTITY,
  NAV_ITEMS,
  POSTAL_ADDRESS,
  BOOKING,
} from "../content/site.ts";

export function esc(value: unknown): string {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Inline SVG brand mark: a point travelling along a flow line that ends in a tick. */
export function brandFlow(extraClass = ""): string {
  return `<svg class="brand-flow ${extraClass}" viewBox="0 0 36 18" width="36" height="18" aria-hidden="true" focusable="false"><path class="brand-line" d="M1 9 C 8 9, 10 3, 17 3 S 25 14, 31 13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle class="brand-point" cx="12" cy="5.2" r="2" fill="currentColor"/><path class="brand-tick" d="M27.5 10.5 L 31.5 13 L 27 15.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

/** One shared inline symbol definition per page. */
export function stampDefs(): string {
  return `<svg class="stamp-defs" width="0" height="0" aria-hidden="true" focusable="false">
  <symbol id="stamp-mark" viewBox="0 0 260 120">
    <g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
      <path d="M15 19 L244 15 L248 102 L13 106 Z" stroke-width="4.6" opacity=".92"/>
      <path d="M21 27 L239 24 L241 95 L20 99 Z" stroke-width="1.5" opacity=".7"/>
      <path d="M14 33 l-6 9 M247 58 l6 7 M33 107 l-12 -3 M214 14 l11 -4 M93 13 l4 -6 M172 105 l-4 7 M12 82 l-5 4 M248 92 l5 -3" stroke-width="2" opacity=".75"/>
    </g>
    <text x="130" y="72" text-anchor="middle" font-family="Instrument Serif, Georgia, serif" font-size="46" font-weight="700" letter-spacing="3" fill="currentColor">APPROVED</text>
    <text x="130" y="93" text-anchor="middle" font-family="JetBrains Mono, ui-monospace, monospace" font-size="8.5" letter-spacing="2" fill="currentColor">FLOWPOINT AI / HUMAN SIGN-OFF</text>
  </symbol>
</svg>`;
}

export function stamp(modifier = ""): string {
  return `<span class="stamp ${modifier}" role="img" aria-label="Approved"><svg viewBox="0 0 260 120" aria-hidden="true" focusable="false"><use href="#stamp-mark"></use></svg></span>`;
}

export function wordmark(extraClass = ""): string {
  return `<span class="wordmark ${extraClass}">FlowPoint${brandFlow()}</span>`;
}

function isActive(path: string, href: string): boolean {
  const clean = href.replace(/\/$/, "");
  if (clean === "") return path === "/";
  return path === clean || path.startsWith(clean + "/");
}

export function header(path: string): string {
  const links = NAV_ITEMS.map(
    (item) =>
      `<li><a class="nav-link${isActive(path, item.href) ? " is-active" : ""}" href="${item.href}"${
        isActive(path, item.href) ? ' aria-current="page"' : ""
      }>${esc(item.label)}</a></li>`,
  ).join("");
  const mobileLinks = NAV_ITEMS.map(
    (item) => `<li><a class="mobile-link" href="${item.href}"${isActive(path, item.href) ? ' aria-current="page"' : ""}>${esc(item.label)}</a></li>`,
  ).join("");
  return `<a class="skip-link" href="#main">Skip to content</a>
<div class="progress-bar" aria-hidden="true"><span data-progress></span></div>
<header class="site-header" data-header>
  <div class="header-inner">
    <a class="brand" href="/" aria-label="FlowPoint AI, home">${wordmark()}</a>
    <nav class="nav" aria-label="Primary">
      <ul class="nav-links">${links}</ul>
    </nav>
    <div class="header-actions">
      <a class="header-link" href="/workload-check/">Measure your workload</a>
      <a class="btn btn--primary btn--small magnetic" href="/book/">Book a call</a>
      <button class="palette-trigger" type="button" data-palette-open aria-label="Open quick navigation">Search <kbd>Ctrl K</kbd></button>
      <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="mobile-menu" data-menu-toggle>
        <span class="menu-toggle-open">Menu</span><span class="menu-toggle-close" hidden>Close</span>
      </button>
    </div>
  </div>
  <div class="mobile-menu" id="mobile-menu" data-mobile-menu hidden>
    <nav aria-label="Mobile">
      <ul class="mobile-links">
        ${mobileLinks}
        <li><a class="mobile-link mobile-link--sub" href="/workload-check/">Measure your workload</a></li>
        <li><a class="mobile-link mobile-link--sub" href="/book/">Book a call</a></li>
      </ul>
    </nav>
    <p class="mobile-menu-foot mono">FLOWPOINT AI / FOR INDEPENDENT COMMERCIAL BROKERAGES</p>
  </div>
</header>`;
}

export function footer(): string {
  const cols = FOOTER_COLUMNS.map(
    (col) => `<div class="footer-col">
      <h2 class="footer-heading mono">${esc(col.heading)}</h2>
      <ul>${col.links.map((l) => `<li><a class="footer-link" href="${l.href}">${esc(l.label)}</a></li>`).join("")}</ul>
    </div>`,
  ).join("");
  const days = BOOKING.workingDays.join(",");
  return `<footer class="site-footer">
  <div class="container footer-grid">
    <div class="footer-brand">
      <a class="brand brand--footer" href="/" aria-label="FlowPoint AI, home">${wordmark()}</a>
      <p class="footer-line">The inbox desk for independent commercial brokerages.</p>
    </div>
    ${cols}
  </div>
  <div class="container footer-bottom">
    <p class="footer-legal">FlowPoint AI. ${esc(LEGAL_ENTITY)}. ${esc(POSTAL_ADDRESS)}.</p>
    <p class="footer-disclaimer">${esc(DISCLAIMER)}</p>
    <div class="desk-clock" data-desk-clock data-owner-tz="${esc(BOOKING.ownerTimezone)}" data-open="${esc(BOOKING.openTime)}" data-close="${esc(BOOKING.closeTime)}" data-days="${days}">
      <p class="clock-local"><span class="mono">Your desk clock</span> <time data-clock-time>--:--</time></p>
      <p class="clock-status"><span class="status-dot" data-clock-dot aria-hidden="true"></span><span>Desk hours: ${esc(DESK_HOURS)}.</span> <span class="clock-state" data-clock-state>Checking...</span></p>
    </div>
  </div>
</footer>`;
}

export function commandPalette(): string {
  return `<div class="palette-backdrop" data-palette-backdrop hidden>
  <div class="palette" role="dialog" aria-modal="true" aria-labelledby="palette-title" data-palette>
    <h2 id="palette-title" class="visually-hidden">Jump to a page or action</h2>
    <div class="palette-head">
      <label class="visually-hidden" for="palette-input">Jump to a page or action</label>
      <input id="palette-input" class="palette-input" type="text" autocomplete="off" spellcheck="false" placeholder="Jump to a page or action" data-palette-input>
      <kbd class="palette-kbd">Esc</kbd>
    </div>
    <ul class="palette-list" role="listbox" aria-label="Pages and actions" data-palette-list></ul>
    <p class="palette-empty" data-palette-empty hidden>No match. Try “book”, “privacy” or “workload”.</p>
  </div>
</div>`;
}

export function contactEmailLink(label = CONTACT_EMAIL): string {
  return `<a class="text-link" href="mailto:${CONTACT_EMAIL}">${esc(label)}</a>`;
}

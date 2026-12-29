import {
  CONTACT_EMAIL,
  DISCLAIMER,
  FOOTER_COLUMNS,
  LEGAL_ENTITY,
  MOBILE_NAV_ITEMS,
  NAV_ITEMS,
} from "../content/site.ts";

export function esc(value: unknown): string {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Official FlowPoint mark: rounded hexagon, dot and two signal arcs. Traced from the
 * master raster at public/logo-source.png; geometry lives in public/logo.svg.
 * currentColor keeps it legible on paper and on ink without changing the shape. */
export function logoMark(extraClass = ""): string {
  return `<svg class="logo-mark ${extraClass}" viewBox="0 0 500 483" width="28" height="27" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"><path d="M225.3 108.9 Q249 94 272.7 108.9 L355.3 161.1 Q379 176 379 204 L379 273 Q379 301 355.3 315.9 L272.7 368.1 Q249 383 225.3 368.1 L142.7 315.9 Q119 301 119 273 L119 204 Q119 176 142.7 161.1 Z"/><path d="M286.5 265.6 A73.8 73.8 0 0 0 220.7 198.6"/><path d="M326.4 262.1 A113.8 113.8 0 0 0 224.9 158.8"/></g><circle cx="213" cy="272" r="45" fill="currentColor"/></svg>`;
}

/** Inline SVG brand flourish: a point travelling along a flow line that ends in a tick. */
export function brandFlow(extraClass = ""): string {
  return `<svg class="brand-flow ${extraClass}" viewBox="0 0 36 18" width="36" height="18" aria-hidden="true" focusable="false"><path class="brand-line" d="M1 9 C 8 9, 10 3, 17 3 S 25 14, 31 13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle class="brand-point" cx="12" cy="5.2" r="2" fill="currentColor"/><path class="brand-tick" d="M27.5 10.5 L 31.5 13 L 27 15.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

/** One shared inline symbol definition per page. Decorative: hidden from assistive tech and
 * rendered at zero size at the end of the document, so no stamp text sits above the header. */
export function stampDefs(): string {
  return `<svg class="stamp-defs" width="0" height="0" role="presentation" aria-hidden="true" focusable="false">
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
  return `<span class="wordmark ${extraClass}">FlowPoint</span>`;
}

export function brandLockup(): string {
  return `<span class="brand-lockup">${logoMark()}${wordmark()}</span>`;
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
  const mobileLinks = MOBILE_NAV_ITEMS.map(
    (item) => `<li><a class="mobile-link" href="${item.href}"${isActive(path, item.href) ? ' aria-current="page"' : ""}>${esc(item.label)}</a></li>`,
  ).join("");
  // The menu is rendered OUTSIDE <header>: the header's backdrop-filter would become the
  // containing block for this position: fixed panel and collapse it to header height.
  const mobileMenu = `<div class="mobile-menu" id="mobile-menu" data-mobile-menu hidden>
    <div class="mobile-menu-top">
      <button class="menu-close" type="button" data-menu-close>Close</button>
    </div>
    <nav aria-label="Mobile">
      <ul class="mobile-links">
        ${mobileLinks}
        <li><button class="mobile-link mobile-link--sub mobile-search" type="button" data-palette-open>Search</button></li>
      </ul>
    </nav>
    <div class="mobile-menu-cta">
      <a class="btn btn--primary" href="/book/">Book a call</a>
    </div>
  </div>`;
  return `<a class="skip-link" href="#main">Skip to content</a>
<div class="progress-bar" aria-hidden="true"><span data-progress></span></div>
<header class="site-header" data-header>
  <div class="header-inner">
    <a class="brand" href="/" aria-label="FlowPoint AI, home">${brandLockup()}</a>
    <nav class="nav" aria-label="Primary">
      <ul class="nav-links">${links}</ul>
    </nav>
    <div class="header-actions">
      <a class="btn btn--secondary btn--small header-cta" href="/book/">Book a call</a>
      <button class="palette-trigger" type="button" data-palette-open aria-label="Open quick navigation"><svg class="palette-icon" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false"><circle cx="9" cy="9" r="6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M13.5 13.5 L18 18" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
      <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="mobile-menu" data-menu-toggle>
        <span class="menu-toggle-open">Menu</span><span class="menu-toggle-close" hidden>Close</span>
      </button>
    </div>
  </div>
</header>${mobileMenu}`;
}

export function footer(): string {
  const cols = FOOTER_COLUMNS.map(
    (col) => `<div class="footer-col">
      <h2 class="footer-heading">${esc(col.heading)}</h2>
      <ul>${col.links.map((l) => `<li><a class="footer-link" href="${l.href}">${esc(l.label)}</a></li>`).join("")}</ul>
    </div>`,
  ).join("");
  return `<footer class="site-footer">
  <div class="container footer-grid">
    <div class="footer-brand">
      <a class="brand brand--footer" href="/" aria-label="FlowPoint AI, home">${brandLockup()}</a>
    </div>
    ${cols}
  </div>
  <div class="container footer-bottom">
    <p class="footer-legal">FlowPoint AI. ${esc(LEGAL_ENTITY)}.</p>
    <p class="footer-disclaimer">${esc(DISCLAIMER)}</p>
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

/** Slim sticky bottom bar for mobile. Shows after the hero scrolls away;
 * main.ts hides it while a form field or the tool is in view. */
export function mobileCtaBar(): string {
  return `<div class="mobile-cta-bar" data-mobile-cta hidden>
  <a class="btn btn--primary" href="/book/">Book a call</a>
</div>`;
}

export function contactEmailLink(label = CONTACT_EMAIL): string {
  return `<a class="text-link" href="mailto:${CONTACT_EMAIL}">${esc(label)}</a>`;
}

/**
 * Accessible FAQ accordion: each question is an H3 that wraps a button with aria-expanded and
 * aria-controls. The panel is a labelled region, hidden while closed. main.ts toggles the state.
 */
export function faqAccordion(
  items: readonly { q: string; a: string }[],
  options: { idPrefix: string; openFirst?: boolean },
): string {
  return items
    .map((item, i) => {
      const id = `${options.idPrefix}-${i + 1}`;
      const open = Boolean(options.openFirst && i === 0);
      return `<div class="faq-item" id="${id}">
        <h3 class="faq-h">
          <button class="faq-q" type="button" id="${id}-button" aria-expanded="${open ? "true" : "false"}" aria-controls="${id}-panel">
            <span>${esc(item.q)}</span><span class="faq-icon" aria-hidden="true"></span>
          </button>
        </h3>
        <div class="faq-a" id="${id}-panel" role="region" aria-labelledby="${id}-button"${open ? "" : " hidden"}><p>${esc(item.a)}</p></div>
      </div>`;
    })
    .join("");
}

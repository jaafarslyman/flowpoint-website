import { UNSUBSCRIBE_COPY, NOT_FOUND_COPY, COLOPHON_COPY } from "../content/pages/misc.ts";
import { CONTACT_EMAIL, FONT_NAMES } from "../content/site.ts";
import { layout } from "../templates/layout.ts";
import { esc, stamp } from "../templates/ui.ts";

export function renderUnsubscribe(): string {
  const c = UNSUBSCRIBE_COPY;
  const body = `
<section class="page-hero page-hero--compact section--ink">
  <div class="container page-hero-inner">
    <p class="eyebrow mono">FLOWPOINT AI / EMAIL</p>
    <h1 class="display-2">${esc(c.h1)}</h1>
    <p class="lede page-lede">${esc(c.body)}</p>
  </div>
</section>
<section class="section section--paper">
  <div class="container narrow-form">
    <div class="error-summary" role="alert" tabindex="-1" data-unsub-error hidden></div>
    <form class="unsub-form" data-unsub-form novalidate>
      <div class="field" data-field="email">
        <label for="unsub-email">${esc(c.label)}</label>
        <input id="unsub-email" name="email" type="email" autocomplete="email" inputmode="email" required maxlength="254" aria-describedby="unsub-email-error">
        <p class="field-error" id="unsub-email-error" data-error-for="email" hidden></p>
      </div>
      <div class="hp-field" aria-hidden="true">
        <label for="unsub-website">Leave this field empty</label>
        <input id="unsub-website" name="website" type="text" tabindex="-1" autocomplete="off">
      </div>
      <input type="hidden" name="startedAt" value="" data-started-at>
      <button class="btn btn--primary" type="submit">${esc(c.button)}</button>
      <p class="form-status" role="status" aria-live="polite" data-unsub-status></p>
    </form>
    <div class="success-panel" data-unsub-success hidden>
      <p class="success-text" data-unsub-success-text></p>
      <div class="success-stamp" aria-hidden="true">${stamp("stamp--size-sm stamp--static")}</div>
    </div>
    <p class="note-box">${esc(c.note)}</p>
  </div>
</section>`;

  return layout({
    path: "/unsubscribe/",
    title: c.meta.title,
    description: c.meta.description,
    body,
    noindex: true,
    script: "/src/scripts/unsubscribe.ts",
    og: "home",
    bodyClass: "page-unsubscribe",
  });
}

export function renderNotFound(): string {
  const c = NOT_FOUND_COPY;
  const links = c.links.map((l) => `<a class="btn btn--outline" href="${l.href}">${esc(l.label)}</a>`).join("");
  const body = `
<section class="section section--paper notfound-section">
  <div class="container notfound-wrap">
    <p class="eyebrow mono">404 / NOT ON THE DESK</p>
    <h1 class="display-2">${esc(c.h1)}</h1>
    <p class="lede">${esc(c.body)}</p>
    <div class="notfound-actions">${links}<button class="btn btn--ink" type="button" data-palette-open>Search pages</button></div>
    <p class="microline mono">Or write to <a class="text-link" href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>.</p>
  </div>
</section>`;

  return layout({
    path: "/404/",
    title: c.meta.title,
    description: c.meta.description,
    body,
    noindex: true,
    og: "home",
    bodyClass: "page-404",
  });
}

export function renderColophon(): string {
  const c = COLOPHON_COPY;
  const body = `
<section class="page-hero page-hero--compact section--ink">
  <div class="container page-hero-inner">
    <p class="eyebrow mono">FLOWPOINT AI / COLOPHON</p>
    <h1 class="display-2">${esc(c.h1)}</h1>
    <p class="lede page-lede">${esc(c.body)}</p>
  </div>
</section>
<section class="section section--paper">
  <div class="container colophon-grid">
    <div class="colophon-brief">
      <h2 class="h3">${esc(c.briefHeading)}</h2>
      <p class="body-large">${esc(c.briefBody)}</p>
      <div class="colophon-actions">
        <button class="btn btn--primary" type="button" data-copy-brief>${esc(c.copyButton)}</button>
        <a class="btn btn--outline" href="/design.md">Open design.md</a>
        <a class="btn btn--outline" href="/llms.txt">Open llms.txt</a>
      </div>
    </div>

    <section class="specimen" aria-labelledby="spec-palette">
      <h2 class="mono label" id="spec-palette">${esc(c.paletteHeading)}</h2>
      <ul class="swatches">
        <li class="swatch swatch--ink"><span class="swatch-chip"></span><span>Ink <code>#0A0B0D</code></span></li>
        <li class="swatch swatch--graphite"><span class="swatch-chip"></span><span>Graphite <code>#14161A</code></span></li>
        <li class="swatch swatch--bone"><span class="swatch-chip"></span><span>Bone <code>#F3EFE7</code></span></li>
        <li class="swatch swatch--paper"><span class="swatch-chip"></span><span>Paper <code>#FBF9F4</code></span></li>
        <li class="swatch swatch--signal"><span class="swatch-chip"></span><span>Signal vermilion <code>#FF4B1F</code></span></li>
        <li class="swatch swatch--verdigris"><span class="swatch-chip"></span><span>Verdigris <code>#2F6F62</code></span></li>
      </ul>
    </section>

    <section class="specimen" aria-labelledby="spec-type">
      <h2 class="mono label" id="spec-type">${esc(c.typeHeading)}</h2>
      <p class="type-specimen type-specimen--serif">The work is repetitive. The stakes are not.</p>
      <p class="type-specimen type-specimen--sans">FlowPoint reads the request, chases what's missing, drafts the reply, and routes the hard ones.</p>
      <p class="type-specimen type-specimen--mono">4:53 p.m. / APPROVED / FLOWPOINT AI</p>
      <p class="mono">${esc(FONT_NAMES)}</p>
    </section>

    <section class="specimen" aria-labelledby="spec-motion">
      <h2 class="mono label" id="spec-motion">${esc(c.motionHeading)}</h2>
      <div class="curves">
        <figure class="curve">
          <svg viewBox="0 0 200 120" aria-hidden="true"><path class="curve-grid" d="M10 110 H190 M10 10 V110"/><path class="curve-line" d="M10 110 C 54 110, 82 10, 190 10"/></svg>
          <figcaption class="mono">out · cubic-bezier(.22, 1, .36, 1)</figcaption>
        </figure>
        <figure class="curve">
          <svg viewBox="0 0 200 120" aria-hidden="true"><path class="curve-grid" d="M10 110 H190 M10 10 V110"/><path class="curve-line" d="M10 110 C 140 110, 60 10, 190 10"/></svg>
          <figcaption class="mono">in-out · cubic-bezier(.65, 0, .35, 1)</figcaption>
        </figure>
      </div>
      <p class="mono">Durations: 120ms · 240ms · 420ms · 720ms</p>
    </section>

    <section class="specimen specimen--stamp" aria-labelledby="spec-stamp">
      <h2 class="mono label" id="spec-stamp">${esc(c.stampHeading)}</h2>
      <div class="specimen-stamp">${stamp("stamp--size-md stamp--static")}</div>
      <p>Original ink mark. It lands only at human-approval moments: story beat five, simulator approval, booking confirmation, form success.</p>
    </section>
  </div>
</section>`;

  return layout({
    path: "/colophon/",
    title: c.meta.title,
    description: c.meta.description,
    body,
    script: "/src/scripts/colophon.ts",
    og: "home",
    bodyClass: "page-colophon",
  });
}

export function renderKit(): string {
  const body = `
<section class="section section--paper kit-section">
  <div class="container">
    <p class="eyebrow mono">HIDDEN / _KIT</p>
    <h1 class="display-2">Kitchen sink.</h1>
    <p class="lede">Every component and state, for review only. Not linked in navigation.</p>

    <h2 class="h3">Type</h2>
    <p class="display">Display serif</p>
    <p class="h2">Heading two</p>
    <p class="h3">Heading three</p>
    <p class="lede">Lede paragraph with a <a class="text-link" href="/privacy/">drawn link</a>.</p>
    <p class="body-large">Body large paragraph. The work is repetitive. The stakes are not.</p>
    <p class="mono">MONO / TIMESTAMPS / 4:53 P.M.</p>

    <h2 class="h3">Buttons</h2>
    <div class="kit-row">
      <button class="btn btn--primary" type="button">Primary</button>
      <button class="btn btn--primary btn--signal" type="button">Signal primary</button>
      <button class="btn btn--outline" type="button">Outline</button>
      <button class="btn btn--ink" type="button">Ink</button>
      <button class="btn btn--ghost" type="button">Ghost on ink</button>
      <button class="btn btn--text" type="button">Text button</button>
    </div>

    <div class="kit-dark">
      <h2 class="h3">On ink</h2>
      <div class="kit-row">
        <button class="btn btn--primary btn--signal" type="button">Signal primary</button>
        <button class="btn btn--ghost" type="button">Ghost</button>
        <a class="text-link" href="/trust/">Drawn link on ink</a>
      </div>
      <p class="eyebrow mono">MONO EYEBROW</p>
    </div>

    <h2 class="h3">Forms and states</h2>
    <div class="kit-form">
      <div class="field">
        <label for="kit-name">Name</label>
        <input id="kit-name" type="text" value="Sample text">
      </div>
      <div class="field field--error">
        <label for="kit-email">Work email</label>
        <input id="kit-email" type="email" value="not-an-email" aria-invalid="true" aria-describedby="kit-email-error">
        <p class="field-error" id="kit-email-error">Enter a work email we can reply to.</p>
      </div>
      <div class="field">
        <label for="kit-select">Agency size</label>
        <select id="kit-select"><option>5 to 10</option><option>11 to 25</option></select>
      </div>
    </div>
    <div class="error-summary" tabindex="-1">
      <h2 class="error-summary-title">Check these details</h2>
      <ul><li><a href="#kit-email">Work email: Enter a work email we can reply to.</a></li></ul>
    </div>

    <h2 class="h3">Status chips</h2>
    <div class="kit-row">
      <span class="status-chip status-chip--wait">Waiting for approval</span>
      <span class="status-chip status-chip--person">Needs a person</span>
      <span class="status-chip status-chip--done">Sent by your agency</span>
    </div>

    <h2 class="h3">Ticket and stamp</h2>
    <div class="kit-row kit-row--align">
      <div class="ticket ticket--demo">
        <p class="ticket-label mono">FLOWPOINT AI / CALL</p>
        <p class="ticket-time">Monday, March 9</p>
        <p class="ticket-clock mono">10:00 AM</p>
        <p class="ticket-tz mono">America/New_York</p>
      </div>
      <div class="specimen-stamp">${stamp("stamp--size-md stamp--static")}</div>
    </div>

    <h2 class="h3">CTA and pull</h2>
    <p class="pull">The work is repetitive. The stakes are not.</p>
    <p><a class="btn btn--primary" href="/book/">Book a call</a></p>
  </div>
</section>`;

  return layout({
    path: "/_kit/",
    title: "Kitchen sink: FlowPoint AI",
    description: "Hidden component and state reference for the FlowPoint AI design system.",
    body,
    noindex: true,
    og: "home",
    bodyClass: "page-kit",
  });
}

import { FAQ, PACKAGES } from "../content/site.ts";
import { HOME_COPY } from "../content/pages/home.ts";
import { layout, organizationLd, websiteLd } from "../templates/layout.ts";
import { esc, faqAccordion, stamp } from "../templates/ui.ts";

const c = HOME_COPY;

/** Small line visual for each step of the scroll-story. */
function stepVisual(index: number): string {
  const shapes = [
    '<rect x="8" y="6" width="30" height="40" rx="4"/><path d="M15 16h16M15 24h16M15 32h10"/>',
    '<circle cx="23" cy="23" r="14"/><path d="M23 15v9l6 4"/><path d="M40 12l4-4M44 28h5"/>',
    '<path d="M10 12h28v22H22l-8 8V34h-4z"/><path d="M17 21h14M17 27h9"/>',
    '<path d="M8 23h28M30 13l12 10-12 10"/>',
  ];
  return `<span class="how-step-visual" aria-hidden="true"><svg viewBox="0 0 54 48" width="54" height="48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${shapes[index % shapes.length]}</svg></span>`;
}

function howItems() {
  return c.how.items
    .map(
      (item, i) => `<li class="how-step" data-how-step>
        ${stepVisual(i)}
        <div class="how-step-text">
          <h3>${esc(item.name)}</h3>
          <p>${esc(item.text)}</p>
        </div>
      </li>`,
    )
    .join("");
}

function deskLanes() {
  const lanes = ["New", "Needs a person", "Done"];
  return lanes
    .map(
      (lane, i) => `<div class="lane" data-lane="${i}">
        <p class="lane-title">${esc(lane)}</p>
        <div class="lane-items" data-lane-items="${i}"></div>
      </div>`,
    )
    .join("");
}

function packageCards() {
  return PACKAGES.map((p, i) => {
    const primary = i === 0;
    return `<article class="pkg-card${primary ? " pkg-card--primary" : ""}" data-reveal>
        <h3 class="pkg-name">${esc(p.name)}</h3>
        <p class="pkg-price mono-num">${esc(p.price)}</p>
        <p class="pkg-line">${esc(p.line)}</p>
        <span class="pkg-rule" aria-hidden="true"></span>
      </article>`;
  }).join("");
}

function faqTeaser() {
  return faqAccordion(FAQ.slice(0, 5), { idPrefix: "home-faq", openFirst: false });
}

export function renderHome(): string {
  const body = `
<section class="hero" aria-labelledby="hero-title">
  <div class="container hero-grid">
    <div class="hero-copy">
      <h1 class="display hero-title" id="hero-title" data-hero-title>${esc(c.hero.h1)}</h1>
      <p class="hero-sub">${esc(c.hero.sub)}</p>
      <div class="hero-actions">
        <a class="btn btn--primary" href="/book/">${esc(c.hero.primaryCta)}</a>
        <a class="btn btn--secondary" href="/workload-check/">${esc(c.hero.secondaryCta)}</a>
      </div>
      <p class="hero-note">${esc(c.hero.note)}</p>
    </div>
    <div class="hero-visual">
      <div class="desk desk--compact" aria-hidden="true">
        <div class="desk-card">
          <p class="desk-card-label">Inbound</p>
          <p class="desk-card-title">Northgate Mechanical</p>
          <p class="desk-card-body">Certificate needed by five. Additional insured wording attached.</p>
        </div>
        <div class="desk-arrow" aria-hidden="true"></div>
        <div class="desk-card desk-card--draft">
          <p class="desk-card-label">Drafted reply</p>
          <p class="desk-card-title">Draft ready</p>
          <p class="desk-card-body">Certificate for the 44 Mill Road job. Standard wording. Ready for your approval.</p>
        </div>
        <div class="desk-approved">
          <p class="desk-approved-note">A person approved it.</p>
          ${stamp("stamp--compact")}
        </div>
      </div>
      <div class="desk desk--lanes" data-desk>
        <div class="desk-lanes" data-desk-lanes>${deskLanes()}</div>
        <p class="desk-caption">Desk sample data. Sample requests are fictional.</p>
      </div>
    </div>
  </div>
</section>

<section class="section section--paper how-story" aria-labelledby="how-title" data-how-story>
  <div class="container">
    <div class="how-pin" data-how-pin>
      <div class="how-copy">
        <h2 class="h2" id="how-title">${esc(c.how.heading)}</h2>
        <ol class="how-steps" data-how-steps>${howItems()}</ol>
      </div>
      <div class="how-visual" aria-hidden="true">
        <div class="how-visual-panel">
          <p class="how-visual-label">Inbox desk</p>
          <svg class="how-flow" viewBox="0 0 360 180" width="360" height="180" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path class="how-flow-line" d="M22 90 C 80 90, 90 40, 150 40 S 240 140, 300 140"/>
            <circle cx="22" cy="90" r="8"/>
            <circle cx="150" cy="40" r="8"/>
            <circle cx="300" cy="140" r="8"/>
            <path d="M20 24h44M20 34h30"/>
            <circle class="how-flow-point" cx="150" cy="40" r="14"/>
          </svg>
          <div class="how-visual-words"><span>Reads</span><span>Chases</span><span>Drafts</span><span>Routes</span><span>Approved</span></div>
          <div class="how-visual-stamp">${stamp("stamp--size-sm stamp--static")}</div>
        </div>
      </div>
    </div>
  </div>
</section>

<section class="section section--bone" id="try-the-desk" aria-labelledby="desk-title">
  <div class="container">
    <div class="section-head" data-reveal>
      <h2 class="h2" id="desk-title">${esc(c.desk.heading)}</h2>
      <p class="section-sub">${esc(c.desk.sub)}</p>
    </div>
    <div class="sim" data-sim data-presets="${esc(JSON.stringify(c.desk.presets))}" data-reveal>
      <div class="sim-tabs" role="tablist" aria-label="Sample requests">
        ${c.desk.presets
          .map(
            (p, i) =>
              `<button class="sim-tab" type="button" role="tab" id="sim-tab-${esc(p.id)}" aria-controls="sim-panel" aria-selected="${i === 0 ? "true" : "false"}" tabindex="${i === 0 ? "0" : "-1"}" data-sim-preset="${i}">${esc(p.label)}</button>`,
          )
          .join("")}
      </div>
      <p class="sim-sample-note">Sample data</p>
      <div class="sim-panel" id="sim-panel" role="tabpanel" aria-labelledby="sim-tab-clean-request" data-sim-panel tabindex="0">
        <div class="sim-inbound">
          <p class="sim-label">Inbound</p>
          <blockquote class="sim-quote" data-sim-inbound></blockquote>
        </div>
        <div class="sim-desk">
          <p class="sim-label">Desk</p>
          <dl class="sim-steps" data-sim-steps></dl>
          <p class="sim-note" data-sim-note hidden></p>
          <div class="sim-reply" data-sim-reply hidden>
            <p class="sim-label">Simulated reply</p>
            <blockquote class="sim-quote sim-quote--reply" data-sim-reply-text></blockquote>
          </div>
          <div class="sim-actions">
            <p class="sim-status"><span class="status-chip" data-sim-status></span></p>
            <button class="btn btn--primary btn--small" type="button" data-sim-approve>Approve</button>
          </div>
          <div class="sim-stamp-slot" data-sim-stamp aria-hidden="true"></div>
        </div>
      </div>
    </div>
    <p class="sim-footer">${esc(c.desk.footer)}</p>
  </div>
</section>

<section class="section section--ink" aria-labelledby="signoff-title">
  <div class="container signoff-grid">
    <div class="signoff-copy" data-reveal>
      <h2 class="signoff-statement" id="signoff-title">${esc(c.signoff.statement)}</h2>
      <ul class="signoff-bullets">
        ${c.signoff.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}
      </ul>
      <p><a class="text-link" href="/trust/">${esc(c.signoff.link)}</a></p>
    </div>
    <div class="signoff-visual" aria-hidden="true" data-reveal>
      <div class="signoff-card">
        <p class="signoff-card-label">Approval log · sample data</p>
        <div class="signoff-row"><span>Certificate · Northgate</span><span class="signoff-ok">Approved</span></div>
        <div class="signoff-row"><span>Missing wording · Cedar</span><span class="signoff-wait">Waiting</span></div>
        <div class="signoff-row"><span>Coverage question</span><span class="signoff-person">Person</span></div>
        <div class="signoff-card-stamp">${stamp("stamp--size-sm stamp--static")}</div>
      </div>
    </div>
  </div>
</section>

<section class="section section--bone" aria-labelledby="packages-title">
  <div class="container">
    <div class="section-head" data-reveal>
      <h2 class="h2" id="packages-title">${esc(c.packages.heading)}</h2>
      <p class="section-sub">${esc(c.packages.sub)}</p>
    </div>
    <div class="pkg-grid">${packageCards()}</div>
    <p class="pkg-note">${esc(c.packages.note)} <a class="text-link" href="/packages/">See all packages</a>.</p>
    <div class="section-cta"><a class="btn btn--primary" href="/book/">${esc(c.packages.cta)}</a></div>
  </div>
</section>

<section class="section section--ink" aria-labelledby="strip-title">
  <div class="container">
    <div class="tool-strip" data-reveal>
      <div class="tool-strip-visual" aria-hidden="true">
        <span class="tool-strip-num mono-num">4.33</span>
        <span class="tool-strip-cap">weeks a month · sample</span>
      </div>
      <div class="tool-strip-copy">
        <p id="strip-title">${esc(c.strip.text)}</p>
      </div>
      <a class="btn btn--primary" href="/workload-check/">${esc(c.strip.cta)}</a>
    </div>
  </div>
</section>

<section class="section section--paper booking-section" id="book" aria-labelledby="home-book-title">
  <div class="container">
    <div class="section-head" data-reveal>
      <h2 class="h2" id="home-book-title">${esc(c.book.heading)}</h2>
      <p class="section-sub">${esc(c.book.sub)}</p>
    </div>
    <div class="home-book-grid" data-reveal>
      <p class="booking-fallback" data-booking-fallback hidden>Calendar not loading? Write to <a class="text-link" href="mailto:info@flowpoint.sbs">info@flowpoint.sbs</a> and we will book it by hand.</p>
      <div class="calendar" data-home-calendar>
        <div class="calendar-head">
          <p class="week-label" data-week-label aria-live="polite">Loading...</p>
        </div>
        <div class="week-strip" role="group" aria-label="Choose a day" data-week-strip></div>
        <div class="slot-area" aria-live="polite" data-slot-area>
          <p class="loading-line mono">Checking the calendar...</p>
        </div>
        <p class="booking-actions booking-actions--pick">
          <a class="btn btn--primary" href="/book/">Continue on the booking page</a>
        </p>
      </div>
    </div>
  </div>
</section>

<section class="section section--bone" aria-labelledby="home-faq-title">
  <div class="container home-faq">
    <div class="section-head" data-reveal>
      <h2 class="h2" id="home-faq-title">${esc(c.faq.heading)}</h2>
    </div>
    <div class="faq-list" data-reveal>${faqTeaser()}</div>
    <p class="section-link-row"><a class="text-link" href="/faq/">${esc(c.faq.link)}</a></p>
  </div>
</section>
`;
  return layout({
    path: "/",
    title: c.meta.title,
    description: c.meta.description,
    body,
    jsonLd: [organizationLd(), websiteLd()],
    script: "/src/scripts/home.ts",
    og: "home",
    bodyClass: "page-home",
  });
}

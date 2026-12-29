import { FAQ, PACKAGES } from "../content/site.ts";
import { HOME_COPY } from "../content/pages/home.ts";
import { layout, organizationLd, websiteLd } from "../templates/layout.ts";
import { DEMO_VIDEO, heroPicture, screenPicture, stamp3dBlock } from "../templates/media.ts";
import { esc, faqAccordion, stamp } from "../templates/ui.ts";

const c = HOME_COPY;

function heroDevices(): string {
  // Part 3: one composited image. The laptop, the phone and their SVG frames share one
  // light and one shadow, so they never drift apart at a different width.
  return `<div class="hero-stage">${heroPicture()}</div>`;
}

function videoSection(): string {
  return `<section class="section section--paper video-section" id="see-the-desk" aria-labelledby="video-title">
  <div class="container">
    <div class="section-head" data-reveal>
      <h2 class="h2" id="video-title">See the desk run.</h2>
      <p class="section-sub">A ${DEMO_VIDEO.seconds}-second walkthrough of one sample certificate request. <span class="video-tag-inline">Sample data</span></p>
    </div>
    <div class="video-wrap" data-video-root data-reveal>
      <div class="video-frame">
        <video data-demo-video playsinline preload="metadata" controls controlsList="nodownload" disablepictureinpicture poster="${DEMO_VIDEO.poster}" width="1920" height="1080" aria-label="Walkthrough of the FlowPoint desk with a voice-over. Sample data.">
          <source data-src="${DEMO_VIDEO.mp4}" type="video/mp4">
          <source data-src="${DEMO_VIDEO.mp4Mobile}" data-mobile type="video/mp4">
          <source data-src="${DEMO_VIDEO.webm}" type="video/webm">
          <track kind="captions" srclang="en" label="English" src="${DEMO_VIDEO.captions}">
        </video>
        <button class="video-play" type="button" data-video-play><span class="video-play-icon" aria-hidden="true">▶</span> Play the ${DEMO_VIDEO.seconds}-second walkthrough</button>
      </div>
      <p class="video-note">AI-generated voice. Sample data.</p>
    </div>
  </div>
</section>`;
}

/** Part 3: one real product screen per step of the story. Reads=inbox, Chases=the request
 * with the limits to confirm highlighted, Drafts=the draft with cited sources, Routes=the
 * coverage question routed to a person, Approved=the approved draft and the log. */
const HOW_SHOTS = ["inbox", "certificate", "draft", "route", "approved"] as const;

function howDesktop() {
  return `<div class="how-copy">
        <h2 class="h2" id="how-title">${esc(c.how.heading)}</h2>
        <div class="how-card" data-how-card>
          <p class="how-card-count mono-num" data-how-count>Step 1 of 5</p>
          <h3 class="how-card-name" data-how-name>${esc(c.how.items[0].name)}</h3>
          <p class="how-card-text" data-how-text>${esc(c.how.items[0].text)}</p>
        </div>
        <div class="how-pills" data-how-pills aria-hidden="true">
          ${c.how.items.map((item, i) => `<span class="how-pill${i === 0 ? " is-on" : ""}" data-how-pill="${i}">${esc(item.name)}</span>`).join("")}
        </div>
      </div>
      <div class="how-visual" aria-hidden="true">
        <div class="how-visual-panel">
          ${HOW_SHOTS.map((kind, i) => `<div class="how-shot${i === 0 ? " is-on" : ""}" data-how-shot="${i}">${screenPicture(kind, "card", { sizes: "(min-width: 901px) 44vw" })}</div>`).join("")}
        </div>
      </div>`;
}

function howMobile() {
  return c.how.items
    .map(
      (item, i) => `<li class="how-step" data-how-step>
        <p class="how-step-count mono-num">Step ${i + 1} of 5</p>
        <h3>${esc(item.name)}</h3>
        <p>${esc(item.text)}</p>
        <figure class="how-step-shot">${screenPicture(HOW_SHOTS[i], "card", { sizes: "92vw" })}</figure>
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
      ${heroDevices()}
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
      ${howDesktop()}
      <ol class="how-steps how-steps--mobile" data-how-steps>${howMobile()}</ol>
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

${videoSection()}

<section class="section section--ink" aria-labelledby="signoff-title">
  <div class="container signoff-grid">
    <div class="signoff-copy" data-reveal>
      <h2 class="signoff-statement" id="signoff-title">${esc(c.signoff.statement)}</h2>
      <ul class="signoff-bullets">
        ${c.signoff.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}
      </ul>
      <p><a class="text-link" href="/trust/">${esc(c.signoff.link)}</a></p>
    </div>
    <div class="signoff-visual" data-reveal>
      ${stamp3dBlock("stamp3d--home")}
      <p class="signoff-note">Sample certificate. Scroll here, hover or tap to press the stamp. The stamp is a picture of sign-off: in the desk, a person clicks Approve.</p>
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
        <span class="tool-strip-num mono-num">9</span>
        <span class="tool-strip-cap">steps · about 2 minutes</span>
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
        <div class="dp-mount" data-datepicker-mount></div>
        <div class="slot-head" data-slot-head hidden>
          <p class="slot-summary"><span data-slot-summary></span><span class="slot-zone"> · times in <span class="tz-name" data-tz-label></span></span></p>
        </div>
        <div class="slot-area" aria-live="polite" data-slot-area>
          <p class="loading-line mono">Checking the calendar...</p>
        </div>
        <div class="booking-actions booking-actions--pick">
          <a class="btn btn--primary" href="/book/">Continue on the booking page</a>
        </div>
      </div>
      <aside class="booking-side" aria-label="What happens on the call">
        <div class="call-panel">
          <p class="side-label">What happens on the call</p>
          <p class="call-panel-lead">Bring one mailbox. We read it together, then say what we would take off your desk.</p>
          <ul class="call-panel-list">
            <li>Thirty minutes. No slides.</li>
            <li>You ask what you want. We answer plainly.</li>
            <li>You leave with a clear next step, or a clear no.</li>
          </ul>
        </div>
      </aside>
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

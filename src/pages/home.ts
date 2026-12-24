import { BOOKING, FAQ, PACKAGES, TOOL_URL } from "../content/site.ts";
import { HOME_COPY } from "../content/pages/home.ts";
import { layout, organizationLd, websiteLd } from "../templates/layout.ts";
import { esc, stamp } from "../templates/ui.ts";

const c = HOME_COPY;

function verbItems() {
  return c.verbs.items
    .map(
      (item, i) => `<div class="verb-row">
      <h3 class="verb-name"><span class="verb-index mono">0${i + 1}</span>${esc(item.name)}</h3>
      <p class="verb-text">${esc(item.text)}</p>
    </div>`,
    )
    .join("");
}

function storyBeats() {
  return c.story.beats
    .map(
      (beat, i) => `<li class="beat" data-beat="${i}">
        <p class="beat-time mono">${esc(beat.time)}</p>
        <p class="beat-kicker mono">${esc(beat.kicker)}</p>
        <p class="beat-text">${esc(beat.text)}</p>
      </li>`,
    )
    .join("");
}

function deskLanes() {
  const lanes = ["Certificates", "Policy questions", "Needs a person", "Done"];
  return lanes
    .map(
      (lane, i) => `<div class="lane" data-lane="${i}">
        <h3 class="lane-title mono">${esc(lane)}</h3>
        <div class="lane-items" data-lane-items></div>
      </div>`,
    )
    .join("");
}

function packageRows() {
  return PACKAGES.map(
    (p) => `<div class="package-row">
      <div class="package-row-head">
        <span class="package-tag mono">${esc(p.tag)}</span>
        <h3 class="package-name">${esc(p.name)}</h3>
      </div>
      <p class="package-line">${esc(p.line)}</p>
      <p class="package-price mono">${esc(p.price)}</p>
      <a class="text-link package-link" href="/packages/#${p.key}" aria-label="Read more about ${esc(p.name)}">Read more</a>
    </div>`,
  ).join("");
}

function howSteps() {
  return c.howWeWork.steps
    .map(
      (step, i) => `<li class="step">
        <span class="step-num mono">Step ${i + 1}</span>
        <h3 class="step-name">${esc(step.name)}</h3>
        <p class="step-text">${esc(step.text)}</p>
      </li>`,
    )
    .join("");
}

function faqTeaser() {
  return FAQ.slice(0, 5)
    .map(
      (item, i) => `<details class="faq-item"${i === 0 ? " open" : ""}>
        <summary class="faq-q"><span>${esc(item.q)}</span><span class="faq-icon" aria-hidden="true"></span></summary>
        <div class="faq-a"><p>${esc(item.a)}</p></div>
      </details>`,
    )
    .join("");
}

export function renderHome(): string {
  const body = `
<section class="hero section--ink" aria-labelledby="hero-title">
  <div class="container hero-grid">
    <p class="eyebrow mono hero-eyebrow">${esc(c.hero.eyebrow)}</p>
    <h1 class="display hero-title" id="hero-title" data-hero-title>${esc(c.hero.h1)}</h1>
    <div class="hero-copy">
      <p class="lede">${esc(c.hero.sub)}</p>
      <div class="hero-actions">
        <a class="btn btn--primary btn--signal magnetic" href="${TOOL_URL}" target="_blank" rel="noopener">${esc(c.hero.primaryCta)}<span class="visually-hidden"> (opens in a new tab)</span></a>
        <a class="btn btn--ghost" href="/book/">${esc(c.hero.secondaryCta)}</a>
      </div>
      <p class="microline mono">${esc(c.hero.microline)}</p>
    </div>
    <div class="hero-visual">
      <div class="desk" data-desk data-slots='${esc(JSON.stringify(BOOKING))}'>
        <div class="desk-head">
          <p class="mono desk-label">Sample feed. Fictional.</p>
          <button class="desk-pause mono" type="button" data-desk-pause aria-pressed="false">Pause</button>
        </div>
        <div class="desk-lanes" data-desk-lanes>${deskLanes()}</div>
        <p class="desk-announce visually-hidden" aria-live="polite" data-desk-announce></p>
      </div>
      <p class="desk-caption mono">The desk, running. Sample requests are fictional.</p>
    </div>
  </div>
</section>

<section class="section section--paper" data-section data-index-label="The problem" aria-labelledby="problem-title">
  <div class="container">
    <div class="section-head">
      <span class="section-num mono">${esc(c.problem.number)}</span>
      <h2 class="h2" id="problem-title">${esc(c.problem.heading)}</h2>
    </div>
    <div class="problem-body">
      <p class="body-large">${esc(c.problem.body)}</p>
      <p class="pull">${esc(c.problem.pull)}</p>
    </div>
  </div>
</section>

<section class="section section--ink" data-section data-index-label="What it does" aria-labelledby="verbs-title">
  <div class="container">
    <div class="section-head">
      <span class="section-num mono">${esc(c.verbs.number)}</span>
      <h2 class="h2" id="verbs-title">${esc(c.verbs.heading)}</h2>
    </div>
    <div class="verbs-list">${verbItems()}</div>
    <p class="verbs-closer">${esc(c.verbs.closer)}</p>
  </div>
</section>

<section class="story section--bone" id="story" data-section data-index-label="4:45 p.m." aria-labelledby="story-title">
  <div class="container story-head">
    <div class="section-head">
      <span class="section-num mono">${esc(c.story.number)}</span>
      <h2 class="h2" id="story-title">${esc(c.story.heading)} <span class="story-sub">${esc(c.story.sub)}</span></h2>
    </div>
    <p class="story-label mono">${esc(c.story.label)}</p>
  </div>
  <div class="story-wrap" data-story>
    <div class="story-pin" data-story-pin>
      <div class="story-stage">
        <div class="story-progress" aria-hidden="true"><span data-story-bar></span></div>
        <ol class="story-beats" data-story-beats>${storyBeats()}</ol>
        <div class="story-stamp" data-story-stamp>${stamp("stamp--size-sm")}</div>
        <p class="story-fictional mono">${esc(c.story.fictional)}</p>
      </div>
    </div>
  </div>
  <div class="container story-close">
    <p class="closing display-2">${esc(c.story.closing)}</p>
  </div>
</section>

<section class="section section--ink" id="try-the-desk" data-section data-index-label="Try the desk" aria-labelledby="desk-title">
  <div class="container">
    <div class="section-head">
      <span class="section-num mono">${esc(c.desk.number)}</span>
      <h2 class="h2" id="desk-title">${esc(c.desk.heading)}</h2>
      <p class="section-sub">${esc(c.desk.sub)}</p>
    </div>
    <div class="sim" data-sim data-presets="${esc(JSON.stringify(c.desk.presets))}">
      <div class="sim-tabs" role="tablist" aria-label="Sample requests">
        ${c.desk.presets
          .map(
            (p, i) =>
              `<button class="sim-tab mono" type="button" role="tab" id="sim-tab-${esc(p.id)}" aria-controls="sim-panel" aria-selected="${i === 0 ? "true" : "false"}" tabindex="${i === 0 ? "0" : "-1"}" data-sim-preset="${i}">${esc(p.label)}</button>`,
          )
          .join("")}
      </div>
      <div class="sim-panel" id="sim-panel" role="tabpanel" aria-labelledby="sim-tab-clean-request" data-sim-panel tabindex="0">
        <div class="sim-inbound">
          <p class="mono label">Inbound</p>
          <blockquote class="sim-quote" data-sim-inbound></blockquote>
        </div>
        <div class="sim-desk">
          <p class="mono label">Desk</p>
          <dl class="sim-steps" data-sim-steps></dl>
          <p class="sim-note" data-sim-note hidden></p>
          <div class="sim-reply" data-sim-reply hidden>
            <p class="mono label">Simulated reply</p>
            <blockquote class="sim-quote sim-quote--reply" data-sim-reply-text></blockquote>
          </div>
          <div class="sim-actions">
            <p class="sim-status"><span class="status-chip" data-sim-status></span></p>
            <button class="btn btn--primary btn--small" type="button" data-sim-approve>Approve</button>
          </div>
          <div class="sim-stamp-slot" data-sim-stamp aria-hidden="true"></div>
        </div>
        <p class="sim-footer mono">${esc(c.desk.footer)}</p>
      </div>
    </div>
  </div>
</section>

<section class="section section--paper" data-section data-index-label="Packages" aria-labelledby="packages-title">
  <div class="container">
    <div class="section-head">
      <span class="section-num mono">${esc(c.packages.number)}</span>
      <h2 class="h2" id="packages-title">${esc(c.packages.heading)}</h2>
    </div>
    <div class="package-rows">${packageRows()}</div>
    <p class="section-link-row"><a class="text-link" href="/packages/">${esc(c.packages.linkLabel)}</a></p>
  </div>
</section>

<section class="signoff-teaser section--bone" data-section data-index-label="The sign-off rule" aria-labelledby="signoff-title">
  <div class="container signoff-grid">
    <span class="section-num mono">${esc(c.signoff.number)}</span>
    <div>
      <h2 class="h2 h2--serif-italic" id="signoff-title">${esc(c.signoff.heading)}</h2>
      <p class="body-large">${esc(c.signoff.body)}</p>
      <p><a class="btn btn--ink" href="/trust/">${esc(c.signoff.link)}</a></p>
    </div>
  </div>
</section>

<section class="section section--paper" id="measure" data-section data-index-label="Measure it" aria-labelledby="measure-title">
  <div class="container measure-grid">
    <div class="measure-copy">
      <div class="section-head">
        <span class="section-num mono">${esc(c.measure.number)}</span>
        <h2 class="h2" id="measure-title">${esc(c.measure.heading)}</h2>
      </div>
      <p class="body-large">${esc(c.measure.body)}</p>
    </div>
    <div class="calc" data-calc>
      <div class="calc-fields">
        <div class="field">
          <label for="calc-requests">Certificate requests per week</label>
          <input id="calc-requests" name="requests" type="number" inputmode="numeric" min="0" max="5000" step="1" value="12" data-calc-requests>
        </div>
        <div class="field">
          <label for="calc-minutes">Minutes each</label>
          <input id="calc-minutes" name="minutes" type="number" inputmode="numeric" min="0" max="600" step="1" value="12" data-calc-minutes>
        </div>
        <div class="field">
          <label for="calc-rate">Hourly cost of staff time (USD)</label>
          <input id="calc-rate" name="rate" type="number" inputmode="decimal" min="0" max="1000" step="1" value="30" data-calc-rate>
        </div>
      </div>
      <div class="calc-output" aria-live="polite">
        <div class="calc-result">
          <p class="mono label">Hours per week</p>
          <p class="calc-number" data-calc-hours>2.4</p>
        </div>
        <div class="calc-result">
          <p class="mono label">Cost per month</p>
          <p class="calc-number" data-calc-cost>$311.76</p>
        </div>
        <p class="calc-estimate mono">${esc(c.measure.estimateLabel)}</p>
        <p class="calc-formula mono">hours/week = requests × minutes ÷ 60<br>cost/month = hours × rate × 4.33</p>
      </div>
      <p class="calc-cta"><a class="btn btn--primary" href="${TOOL_URL}" target="_blank" rel="noopener">${esc(c.measure.cta)}<span class="visually-hidden"> (opens in a new tab)</span></a></p>
    </div>
  </div>
</section>

<section class="section section--ink" data-section data-index-label="How we work" aria-labelledby="how-title">
  <div class="container">
    <div class="section-head">
      <span class="section-num mono">${esc(c.howWeWork.number)}</span>
      <h2 class="h2" id="how-title">${esc(c.howWeWork.heading)}</h2>
    </div>
    <ol class="steps">${howSteps()}</ol>
    <p class="steps-note mono">${esc(c.howWeWork.note)}</p>
  </div>
</section>

<section class="section section--paper" data-section data-index-label="Built for" aria-labelledby="fit-title">
  <div class="container">
    <div class="section-head">
      <span class="section-num mono">${esc(c.builtFor.number)}</span>
      <h2 class="h2" id="fit-title">${esc(c.builtFor.heading)}</h2>
    </div>
    <div class="fit-grid">
      <div class="fit-col fit-col--yes">
        <h3 class="fit-heading">Built for</h3>
        <ul>${c.builtFor.built.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
      </div>
      <div class="fit-col fit-col--no">
        <h3 class="fit-heading">Not for</h3>
        <ul>${c.builtFor.notFor.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
      </div>
    </div>
  </div>
</section>

<section class="section section--bone" data-section data-index-label="FAQ" aria-labelledby="faq-title">
  <div class="container faq-home">
    <div class="section-head">
      <span class="section-num mono">${esc(c.faq.number)}</span>
      <h2 class="h2" id="faq-title">${esc(c.faq.heading)}</h2>
    </div>
    <div class="faq-list">${faqTeaser()}</div>
    <p class="section-link-row"><a class="text-link" href="/faq/">${esc(c.faq.link)}</a></p>
  </div>
</section>

<section class="final-cta section--ink" aria-labelledby="final-title">
  <div class="container final-cta-inner">
    <h2 class="h2" id="final-title">${esc(c.finalCta.heading)}</h2>
    <div class="final-actions">
      <a class="btn btn--primary btn--signal magnetic" href="${TOOL_URL}" target="_blank" rel="noopener">${esc(c.finalCta.primary)}<span class="visually-hidden"> (opens in a new tab)</span></a>
      <a class="btn btn--ghost" href="/book/">${esc(c.finalCta.secondary)}</a>
    </div>
    <p class="microline mono">${esc(c.finalCta.microline)}</p>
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

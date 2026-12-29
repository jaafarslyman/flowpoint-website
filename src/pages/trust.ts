import { TRUST_COPY } from "../content/pages/trust.ts";
import { layout } from "../templates/layout.ts";
import { screenPicture, stamp3dBlock } from "../templates/media.ts";
import { esc } from "../templates/ui.ts";

const c = TRUST_COPY;

export function renderTrust(): string {
  const rules = c.rules
    .map(
      (rule) => `<div class="rule-item">
      <h2 class="rule-statement">${esc(rule.statement)}</h2>
      <p class="rule-text">${esc(rule.text)}</p>
    </div>`,
    )
    .join("");

  const body = `
<section class="page-hero section--ink">
  <div class="container page-hero-inner">
    <h1 class="display-2">${esc(c.h1)}</h1>
    <p class="lede page-lede">${esc(c.lede)}</p>
  </div>
</section>
<section class="section section--paper trust-draft-section" aria-labelledby="trust-draft-title">
  <div class="container">
    <div class="section-head" data-reveal>
      <h2 class="h2" id="trust-draft-title">Every draft shows its sources.</h2>
      <p class="section-sub">A person reads the draft, checks the citation and clicks Approve. FlowPoint never sends on its own.</p>
    </div>
    <div class="trust-desk" data-reveal>
      <figure class="trust-shot">
        <div class="tilt-frame">${screenPicture("draft", "card", { sizes: "(min-width: 901px) 760px, 92vw" })}</div>
        <figcaption>Sample data. Draft reply with two cited sources and the Approve button.</figcaption>
      </figure>
    </div>
  </div>
</section>
<section class="section section--ink trust-stamp-section" aria-labelledby="trust-stamp-title">
  <div class="container trust-stamp-grid">
    <div data-reveal>
      <h2 class="h2" id="trust-stamp-title">Approved means a person approved it.</h2>
      <p class="lede">Scroll here, hover or tap the stamp to press it. Sample certificate, sample mark: in the desk, a person clicks Approve and the log records it.</p>
    </div>
    <div data-reveal>${stamp3dBlock("stamp3d--trust")}</div>
  </div>
</section>
<section class="section section--paper">
  <div class="container trust-rules">${rules}</div>
</section>
<section class="section section--bone">
  <div class="container trust-notes">
    <div class="trust-note">
      <h2 class="h3">${esc(c.data.heading)}</h2>
      <p class="body-large">${esc(c.data.text)}</p>
      <p><a class="text-link" href="/privacy/">${esc(c.data.link)}</a></p>
    </div>
    <div class="trust-note">
      <h2 class="h3">${esc(c.wontClaim.heading)}</h2>
      <p class="body-large">${esc(c.wontClaim.text)}</p>
    </div>
  </div>
</section>
<section class="final-cta section--ink">
  <div class="container final-cta-inner">
    <h2 class="h2">The work moves. The sign-off stays human.</h2>
    <div class="final-actions">
      <a class="btn btn--primary" href="/book/">${esc(c.cta)}</a>
      <a class="btn btn--secondary" href="/workload-check/">Measure your workload (free)</a>
    </div>
    <p class="hero-note">Thirty minutes. No slides.</p>
  </div>
</section>`;

  return layout({
    path: "/trust/",
    title: c.meta.title,
    description: c.meta.description,
    body,
    og: "trust",
    bodyClass: "page-trust",
  });
}

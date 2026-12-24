import { TRUST_COPY } from "../content/pages/trust.ts";
import { layout } from "../templates/layout.ts";
import { esc } from "../templates/ui.ts";

const c = TRUST_COPY;

export function renderTrust(): string {
  const rules = c.rules
    .map(
      (rule) => `<div class="rule-item" data-section data-index-label="${esc(rule.statement)}">
      <h2 class="rule-statement"><span class="rule-num mono">${esc(rule.number)}</span>${esc(rule.statement)}</h2>
      <p class="rule-text">${esc(rule.text)}</p>
    </div>`,
    )
    .join("");

  const body = `
<section class="page-hero section--ink">
  <div class="container page-hero-inner">
    <p class="eyebrow mono">FLOWPOINT AI / THE SIGN-OFF RULE</p>
    <h1 class="display-2">${esc(c.h1)}</h1>
    <p class="lede page-lede">${esc(c.lede)}</p>
  </div>
</section>
<section class="section section--paper">
  <div class="container trust-rules">${rules}</div>
</section>
<section class="section section--bone">
  <div class="container trust-notes">
    <div class="trust-note" data-section data-index-label="Your data">
      <h2 class="h3">${esc(c.data.heading)}</h2>
      <p class="body-large">${esc(c.data.text)}</p>
      <p><a class="text-link" href="/privacy/">${esc(c.data.link)}</a></p>
    </div>
    <div class="trust-note" data-section data-index-label="What we won't claim">
      <h2 class="h3">${esc(c.wontClaim.heading)}</h2>
      <p class="body-large">${esc(c.wontClaim.text)}</p>
    </div>
  </div>
</section>
<section class="final-cta section--ink">
  <div class="container final-cta-inner">
    <h2 class="h2">The work moves. The sign-off stays human.</h2>
    <div class="final-actions">
      <a class="btn btn--primary btn--signal magnetic" href="/book/">${esc(c.cta)}</a>
      <a class="btn btn--ghost" href="/workload-check/">Measure your workload (free)</a>
    </div>
    <p class="microline mono">Thirty minutes. No slides.</p>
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

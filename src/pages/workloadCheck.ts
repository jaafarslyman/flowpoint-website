import { TOOL_URL } from "../content/site.ts";
import { WORKLOAD_CHECK_COPY } from "../content/pages/workloadCheck.ts";
import { layout } from "../templates/layout.ts";
import { esc } from "../templates/ui.ts";

const c = WORKLOAD_CHECK_COPY;

export function renderWorkloadCheck(): string {
  const body = `
<section class="page-hero section--ink">
  <div class="container page-hero-inner">
    <p class="eyebrow mono">FLOWPOINT AI / FREE CHECK</p>
    <h1 class="display-2">${esc(c.h1)}</h1>
    <p class="lede page-lede">${esc(c.lede)}</p>
  </div>
</section>
<section class="section section--paper">
  <div class="container workload-grid">
    <div class="workload-main">
      <p class="body-large">${esc(c.body)}</p>
      <div class="workload-actions">
        <a class="btn btn--primary btn--signal magnetic" href="${TOOL_URL}" target="_blank" rel="noopener">${esc(c.primaryCta)}<span class="visually-hidden"> (opens in a new tab)</span></a>
        <a class="btn btn--outline" href="/book/">${esc(c.secondaryCta)}</a>
      </div>
      <p class="microline mono">Six taps. No login. The number arrives by email.</p>
    </div>
    <aside class="workload-side" aria-label="What the check is and is not">
      <p class="mono label">What it is not</p>
      <p class="workload-not">${esc(c.sidebar.label.replace(/^What it is not:\s*/, ""))}</p>
      <hr class="hairline">
      <h2 class="h3">${esc(c.sidebar.heading)}</h2>
      <p>${esc(c.sidebar.text)} <a class="text-link" href="/privacy/">Privacy policy</a>.</p>
    </aside>
  </div>
</section>`;

  return layout({
    path: "/workload-check/",
    title: c.meta.title,
    description: c.meta.description,
    body,
    og: "workload-check",
    bodyClass: "page-workload",
  });
}

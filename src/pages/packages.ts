import { FAQ, PACKAGES } from "../content/site.ts";
import { PACKAGES_COPY } from "../content/pages/packages.ts";
import { layout } from "../templates/layout.ts";
import { esc } from "../templates/ui.ts";

const c = PACKAGES_COPY;

export function renderPackages(): string {
  const blocks = PACKAGES.map(
    (p, i) => `<article class="package-block${i === 0 ? " package-block--entry" : ""}" id="${p.key}" data-section data-index-label="${esc(p.name)}" aria-labelledby="${p.key}-title">
      <header class="package-block-head">
        <div>
          <span class="package-tag mono">${esc(p.tag)}</span>
          <h2 class="h3 package-block-name" id="${p.key}-title">${esc(p.name)}</h2>
        </div>
        <p class="package-block-price">${esc(p.price)}</p>
      </header>
      <p class="package-block-line">${esc(p.line)}</p>
      <div class="package-block-body">
        <div>
          <h3 class="mono label">Includes</h3>
          <ul class="package-includes">
            ${p.includes.map((item) => `<li>${esc(item)}</li>`).join("")}
          </ul>
        </div>
        <div class="package-best">
          <h3 class="mono label">Best for</h3>
          <p>${esc(p.bestFor)}</p>
          <a class="btn ${i === 0 ? "btn--primary" : "btn--outline"}" href="/book/">Book a call</a>
        </div>
      </div>
    </article>`,
  ).join("");

  const faqs = FAQ.slice(0, 8)
    .map(
      (item, i) => `<details class="faq-item"${i === 0 ? " open" : ""}>
        <summary class="faq-q"><span>${esc(item.q)}</span><span class="faq-icon" aria-hidden="true"></span></summary>
        <div class="faq-a"><p>${esc(item.a)}</p></div>
      </details>`,
    )
    .join("");

  const body = `
<section class="page-hero section--ink">
  <div class="container page-hero-inner">
    <p class="eyebrow mono">FLOWPOINT AI / PACKAGES</p>
    <h1 class="display-2">${esc(c.h1)}</h1>
    <p class="lede page-lede">${esc(c.intro)}</p>
  </div>
</section>
<section class="section section--paper">
  <div class="container">
    <div class="package-blocks">${blocks}</div>
    <p class="package-note">${esc(c.note)}</p>
  </div>
</section>
<section class="section section--bone">
  <div class="container faq-home">
    <div class="section-head">
      <span class="section-num mono">FAQ</span>
      <h2 class="h2">${esc(c.faqHeading)}</h2>
    </div>
    <div class="faq-list">${faqs}</div>
    <p class="section-link-row"><a class="text-link" href="/faq/">All questions</a></p>
  </div>
</section>
<section class="final-cta section--ink">
  <div class="container final-cta-inner">
    <h2 class="h2">Start with the desk that hurts most.</h2>
    <div class="final-actions">
      <a class="btn btn--primary btn--signal magnetic" href="/book/">Book a call</a>
      <a class="btn btn--ghost" href="/workload-check/">Measure your workload (free)</a>
    </div>
    <p class="microline mono">Thirty minutes. No slides.</p>
  </div>
</section>`;

  return layout({
    path: "/packages/",
    title: c.meta.title,
    description: c.meta.description,
    body,
    og: "packages",
    bodyClass: "page-packages",
  });
}

import { FAQ, PACKAGES } from "../content/site.ts";
import { PACKAGES_COPY } from "../content/pages/packages.ts";
import { layout } from "../templates/layout.ts";
import { screenPicture, type ScreenKind } from "../templates/media.ts";
import { esc } from "../templates/ui.ts";

const c = PACKAGES_COPY;
// One desk screen per tier showing what the tier includes, in PACKAGES order.
const TIER_SCREENS: { kind: ScreenKind; caption: string }[] = [
  { kind: "certificate", caption: "Certificate Desk: a certificate request with extracted fields and limits to confirm. Sample data." },
  { kind: "inbox", caption: "Service Inbox: the whole service inbox, triaged and labelled. Sample data." },
  { kind: "memory", caption: "Agency Operations: client memory with preferred contact and standing instructions. Sample data." },
];

export function renderPackages(): string {
  const blocks = PACKAGES.map(
    (p, i) => `<article class="package-block${i === 0 ? " package-block--entry" : ""}" id="${p.key}" aria-labelledby="${p.key}-title">
      <header class="package-block-head">
        <h2 class="h3 package-block-name" id="${p.key}-title">${esc(p.name)}</h2>
        <p class="package-block-price">${esc(p.price)}</p>
      </header>
      <p class="package-block-line">${esc(p.line)}</p>
      <figure class="package-shot">
        <div class="tilt-frame">${screenPicture(TIER_SCREENS[i % TIER_SCREENS.length].kind, "card", { sizes: "(min-width: 1240px) 600px, 92vw" })}</div>
        <figcaption>${esc(TIER_SCREENS[i % TIER_SCREENS.length].caption)}</figcaption>
      </figure>
      <div class="package-block-body">
        <div>
          <h3 class="side-label">Includes</h3>
          <ul class="package-includes">
            ${p.includes.map((item) => `<li>${esc(item)}</li>`).join("")}
          </ul>
        </div>
        <div class="package-best">
          <h3 class="side-label">Best for</h3>
          <p>${esc(p.bestFor)}</p>
          <a class="btn ${i === 0 ? "btn--primary" : "btn--secondary"}" href="/book/">Book a call</a>
        </div>
      </div>
    </article>`,
  ).join("");

  const summary = PACKAGES.map(
    (p) => `<div class="package-summary-item">
      <p class="package-summary-name">${esc(p.name)}</p>
      <p class="package-summary-price mono">${esc(p.price)}</p>
      <p class="package-summary-line">${esc(p.line)}</p>
    </div>`,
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
    <h1 class="display-2">${esc(c.h1)}</h1>
    <p class="lede page-lede">${esc(c.intro)}</p>
  </div>
</section>
<section class="section section--paper">
  <div class="container">
    <div class="package-summary" aria-label="The three packages at a glance">${summary}</div>
    <div class="package-blocks">${blocks}</div>
    <p class="package-note">${esc(c.note)}</p>
  </div>
</section>
<section class="section section--bone">
  <div class="container faq-home">
    <div class="section-head">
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
      <a class="btn btn--primary" href="/book/">Book a call</a>
      <a class="btn btn--secondary" href="/workload-check/">Measure your workload (free)</a>
    </div>
    <p class="hero-note">Thirty minutes. No slides.</p>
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

import { FAQ } from "../content/site.ts";
import { FAQ_COPY } from "../content/pages/faq.ts";
import { faqLd, layout, organizationLd } from "../templates/layout.ts";
import { esc } from "../templates/ui.ts";

const c = FAQ_COPY;

export function renderFaq(): string {
  const items = FAQ.map(
    (item, i) => `<details class="faq-item" id="faq-${i + 1}"${i === 0 ? " open" : ""}>
      <summary class="faq-q"><span>${esc(item.q)}</span><span class="faq-icon" aria-hidden="true"></span></summary>
      <div class="faq-a"><p>${esc(item.a)}</p></div>
    </details>`,
  ).join("");

  const body = `
<section class="page-hero section--ink">
  <div class="container page-hero-inner">
    <p class="eyebrow mono">FLOWPOINT AI / FAQ</p>
    <h1 class="display-2">${esc(c.h1)}</h1>
    <p class="lede page-lede">${esc(c.intro)}</p>
  </div>
</section>
<section class="section section--paper">
  <div class="container faq-page">
    <div class="faq-list faq-list--full">${items}</div>
    <div class="faq-aside">
      <p class="mono label">Still unsure?</p>
      <p class="body-large">Ask us on a call, or write to us. We answer plainly.</p>
      <div class="faq-aside-actions">
        <a class="btn btn--ink" href="/book/">Book a call</a>
        <a class="btn btn--outline" href="/contact/">Write to us</a>
      </div>
    </div>
  </div>
</section>`;

  return layout({
    path: "/faq/",
    title: c.meta.title,
    description: c.meta.description,
    body,
    jsonLd: [organizationLd(), faqLd(FAQ)],
    og: "home",
    bodyClass: "page-faq",
  });
}

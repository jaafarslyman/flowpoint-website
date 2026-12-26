import { FAQ } from "../content/site.ts";
import { FAQ_COPY } from "../content/pages/faq.ts";
import { faqLd, layout, organizationLd } from "../templates/layout.ts";
import { esc, faqAccordion } from "../templates/ui.ts";

const c = FAQ_COPY;

export function renderFaq(): string {
  const items = faqAccordion(FAQ, { idPrefix: "faq", openFirst: true });

  const body = `
<section class="page-hero section--ink">
  <div class="container page-hero-inner">
    <h1 class="display-2">${esc(c.h1)}</h1>
    <p class="lede page-lede">${esc(c.intro)}</p>
  </div>
</section>
<section class="section section--paper">
  <div class="container faq-page">
    <div class="faq-list faq-list--full">
      <h2 class="visually-hidden">Questions and answers</h2>
      ${items}
    </div>
    <div class="faq-aside">
      <p class="side-label">Still unsure?</p>
      <p class="body-large">Ask us on a call, or write to us. We answer plainly.</p>
      <div class="faq-aside-actions">
        <a class="btn btn--secondary" href="/book/">Book a call</a>
        <a class="btn btn--secondary" href="/contact/">Write to us</a>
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

import { PRODUCT_COPY } from "../content/pages/product.ts";
import { layout } from "../templates/layout.ts";
import { esc } from "../templates/ui.ts";

const c = PRODUCT_COPY;

export function renderProduct(): string {
  const sections = c.sections
    .map((section) => {
      if ("items" in section && section.items) {
        const items = section.items
          .map(
            (item) => `<div class="verb-row verb-row--compact">
            <h3 class="verb-name">${esc(item.name)}</h3>
            <p class="verb-text">${esc(item.text)}</p>
          </div>`,
          )
          .join("");
        return `<section class="prose-section" id="${esc(section.id)}" data-section data-index-label="${esc(section.heading)}" aria-labelledby="${esc(section.id)}-title">
          <div class="prose-head">
            <span class="section-num mono">${esc(section.number)}</span>
            <h2 class="h2" id="${esc(section.id)}-title">${esc(section.heading)}</h2>
          </div>
          <div class="verbs-list verbs-list--compact">${items}</div>
        </section>`;
      }
      const body = "body" in section ? section.body : "";
      return `<section class="prose-section" id="${esc(section.id)}" data-section data-index-label="${esc(section.heading)}" aria-labelledby="${esc(section.id)}-title">
        <div class="prose-head">
          <span class="section-num mono">${esc(section.number)}</span>
          <h2 class="h2" id="${esc(section.id)}-title">${esc(section.heading)}</h2>
        </div>
        <p class="body-large">${esc(body)}</p>
      </section>`;
    })
    .join("");

  const body = `
<section class="page-hero section--ink">
  <div class="container page-hero-inner">
    <p class="eyebrow mono">FLOWPOINT AI / PRODUCT</p>
    <h1 class="display-2">${esc(c.h1)}</h1>
    <p class="lede page-lede">${esc(c.intro)}</p>
  </div>
</section>
<section class="section section--paper">
  <div class="container product-flow">
    ${sections}
    <div class="product-closing">
      <a class="btn btn--ink" href="/packages/">${esc(c.closing.packages)}</a>
      <a class="btn btn--outline" href="/book/">${esc(c.closing.book)}</a>
    </div>
  </div>
</section>`;

  return layout({
    path: "/product/",
    title: c.meta.title,
    description: c.meta.description,
    body,
    og: "product",
    bodyClass: "page-product",
  });
}

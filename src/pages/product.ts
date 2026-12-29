import { PRODUCT_COPY } from "../content/pages/product.ts";
import { layout } from "../templates/layout.ts";
import { screenPicture, type ScreenKind } from "../templates/media.ts";
import { esc, stamp } from "../templates/ui.ts";

const c = PRODUCT_COPY;
// One delivered desk screen per verb, in the order of the "What it does" items.
const VERB_SCREENS: { kind: ScreenKind; caption: string }[] = [
  { kind: "inbox", caption: "Reads: the service inbox, with requests sorted and labelled. Sample data." },
  { kind: "certificate", caption: "Chases: a certificate request with the extracted fields and the limits to confirm. Sample data." },
  { kind: "draft", caption: "Drafts: a reply with two cited sources and an Approve button. Sample data." },
  { kind: "activity", caption: "Routes: the activity log shows every step and who it went to. Sample data." },
];

// Part 3: the matching screen at the top of each named section. Alternates sides on desktop.
const SECTION_SHOTS: Record<string, { kind: ScreenKind; caption: string }> = {
  "what-comes-in": { kind: "inbox", caption: "What comes in: the service inbox, sorted and labelled. Sample data." },
  "what-it-does": { kind: "draft", caption: "What it does: a draft reply with two cited sources. Sample data." },
  "what-it-remembers": { kind: "memory", caption: "What it remembers: the client memory panel. Sample data." },
  "what-it-logs": { kind: "activity", caption: "What it logs: the activity log, every step and who approved. Sample data." },
};

function verbIcon(index: number): string {
  const shapes = [
    '<rect x="8" y="6" width="30" height="40" rx="4"/><path d="M15 16h16M15 24h16M15 32h10"/>',
    '<circle cx="23" cy="23" r="14"/><path d="M23 15v9l6 4"/><path d="M40 12l4-4M44 28h5"/>',
    '<path d="M10 12h28v22H22l-8 8V34h-4z"/><path d="M17 21h14M17 27h9"/>',
    '<path d="M8 23h28M30 13l12 10-12 10"/>',
  ];
  return `<span class="verb-card-icon" aria-hidden="true"><svg viewBox="0 0 54 48" width="44" height="40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${shapes[index % shapes.length]}</svg></span>`;
}

function ctaBand(id: string): string {
  return `<div class="cta-band" role="region" aria-labelledby="${id}-title" data-reveal>
    <div class="cta-band-copy">
      <h2 class="h2" id="${id}-title">Bring one mailbox.</h2>
      <p>We read it together, then say what we would take off your desk.</p>
    </div>
    <div class="cta-band-actions">
      <a class="btn btn--primary" href="/book/">${esc(c.closing.book)}</a>
      <a class="btn btn--secondary" href="/workload-check/">Measure your workload (free)</a>
    </div>
  </div>`;
}

export function renderProduct(): string {
  const stripWords = ["Reads", "Chases", "Drafts", "Routes", "Approved"];
  const strip = `<div class="verb-strip" role="img" aria-label="FlowPoint reads, chases, drafts, routes, then a person approves">
    <ol class="verb-strip-list">
      ${stripWords
        .map(
          (word, i) =>
            `<li class="verb-strip-item${i === stripWords.length - 1 ? " verb-strip-item--done" : ""}"><span class="verb-strip-index mono-num">${i + 1}</span><span>${esc(word)}</span></li>`,
        )
        .join("")}
    </ol>
    <span class="verb-strip-stamp" aria-hidden="true">${stamp("stamp--size-sm stamp--static")}</span>
  </div>`;

  const sections = c.sections
    .map((section, sectionIndex) => {
      if ("items" in section && section.items) {
        const items = section.items
          .map((item, i) => {
            const shot = VERB_SCREENS[i % VERB_SCREENS.length];
            return `<article class="verb-card" data-reveal>
            ${verbIcon(i)}
            <h3 class="verb-card-name">${esc(item.name)}</h3>
            <p class="verb-card-text">${esc(item.text)}</p>
            <figure class="verb-card-shot">
              <div class="tilt-frame">${screenPicture(shot.kind, "card", { sizes: "(min-width: 901px) 430px, 92vw" })}</div>
              <figcaption>${esc(shot.caption)}</figcaption>
            </figure>
          </article>`;
          })
          .join("");
        return `<section class="prose-section prose-section--verbs" id="${esc(section.id)}" aria-labelledby="${esc(section.id)}-title">
          <div class="prose-head" data-reveal>
            <h2 class="h2" id="${esc(section.id)}-title">${esc(section.heading)}</h2>
          </div>
          <div class="verb-cards">${items}</div>
        </section>${ctaBand("product-cta-1")}`;
      }
      const body = "body" in section ? section.body : "";
      const shot = SECTION_SHOTS[section.id];
      const flip = sectionIndex % 2 === 1 ? " prose-section--flip" : "";
      const figure = shot
        ? `<figure class="prose-shot" data-reveal>
            <div class="tilt-frame">${screenPicture(shot.kind, "card", { sizes: "(min-width: 901px) 46vw, 92vw" })}</div>
            <figcaption>${esc(shot.caption)}</figcaption>
          </figure>`
        : "";
      return `<section class="prose-section prose-section--split${sectionIndex === 0 ? " prose-section--first" : ""}${flip}" id="${esc(section.id)}" aria-labelledby="${esc(section.id)}-title">
        <div class="prose-copy" data-reveal>
          <h2 class="h2" id="${esc(section.id)}-title">${esc(section.heading)}</h2>
          <p class="body-large">${esc(body)}</p>
        </div>
        ${figure}
      </section>`;
    })
    .join("");

  const beats = c.story.beats
    .map((beat) => {
      const cut = beat.indexOf(" p.m.");
      const time = beat.slice(0, cut + 5);
      const text = beat.slice(cut + 6);
      return `<li class="product-beat" data-reveal>
        <p class="product-beat-time mono-num">${esc(time)}</p>
        <p class="product-beat-text">${esc(text)}</p>
      </li>`;
    })
    .join("");

  const body = `
<section class="page-hero section--ink">
  <div class="container page-hero-inner">
    <h1 class="display-2">${esc(c.h1)}</h1>
    <p class="lede page-lede">${esc(c.intro)}</p>
    ${strip}
  </div>
</section>
<section class="section section--paper">
  <div class="container product-flow">
    ${sections}
  </div>
</section>
<section class="section section--bone" aria-labelledby="product-story-title">
  <div class="container product-flow">
    <div class="section-head" data-reveal>
      <h2 class="h2" id="product-story-title">${esc(c.story.heading)}</h2>
      <p class="section-sub">${esc(c.story.sub)}</p>
    </div>
    <ol class="product-beats">${beats}</ol>
    <p class="product-story-closing" data-reveal>${esc(c.story.closing)}</p>
  </div>
</section>
${ctaBand("product-cta-2")}`;

  return layout({
    path: "/product/",
    title: c.meta.title,
    description: c.meta.description,
    body,
    og: "product",
    bodyClass: "page-product",
  });
}

import { LEGAL_UPDATED_DATE } from "../content/site.ts";
import { PRIVACY_DOC, TERMS_DOC, type LegalDocument } from "../content/pages/legal.ts";
import { layout } from "../templates/layout.ts";
import { esc } from "../templates/ui.ts";

function renderDocument(doc: LegalDocument): string {
  const toc = doc.sections
    .map((s, i) => `<li><a class="text-link" href="#${esc(s.id)}"><span class="mono">${i + 1}.</span> ${esc(s.heading)}</a></li>`)
    .join("");
  const sections = doc.sections
    .map((s, i) => {
      const paragraphs = (s.paragraphs ?? []).map((p) => `<p>${esc(p)}</p>`).join("");
      const items = s.items && s.items.length > 0 ? `<ul class="legal-list">${s.items.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>` : "";
      return `<section class="legal-section" id="${esc(s.id)}" aria-labelledby="${esc(s.id)}-title">
        <h2 class="h3 legal-heading" id="${esc(s.id)}-title"><span class="legal-num mono">${i + 1}.</span> ${esc(s.heading)}</h2>
        ${paragraphs}${items}
      </section>`;
    })
    .join("");
  return `
<section class="page-hero page-hero--compact section--ink">
  <div class="container page-hero-inner">
    <p class="eyebrow mono">FLOWPOINT AI / LEGAL</p>
    <h1 class="display-2">${esc(doc.title)}</h1>
    <p class="lede page-lede">Last updated: ${esc(LEGAL_UPDATED_DATE)}</p>
  </div>
</section>
<section class="section section--paper legal-section-wrap">
  <div class="container legal-layout">
    <nav class="legal-toc" aria-label="Contents">
      <p class="mono label">Contents</p>
      <ol>${toc}</ol>
    </nav>
    <div class="legal-body prose">${sections}</div>
  </div>
</section>`;
}

export function renderPrivacy(): string {
  return layout({
    path: "/privacy/",
    title: PRIVACY_DOC.metaTitle,
    description: PRIVACY_DOC.metaDescription,
    body: renderDocument(PRIVACY_DOC),
    og: "home",
    bodyClass: "page-legal page-privacy",
  });
}

export function renderTerms(): string {
  return layout({
    path: "/terms/",
    title: TERMS_DOC.metaTitle,
    description: TERMS_DOC.metaDescription,
    body: renderDocument(TERMS_DOC),
    og: "home",
    bodyClass: "page-legal page-terms",
  });
}

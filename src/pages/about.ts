import { ABOUT_COPY } from "../content/pages/about.ts";
import { CONTACT_EMAIL } from "../content/site.ts";
import { layout } from "../templates/layout.ts";
import { esc, stamp } from "../templates/ui.ts";

const c = ABOUT_COPY;

export function renderAbout(): string {
  const paragraphs = c.paragraphs.map((p) => `<p class="body-large">${esc(p)}</p>`).join("");
  const principles = c.principles.map((p) => `<li>${esc(p)}</li>`).join("");
  const body = `
<section class="page-hero section--ink">
  <div class="container page-hero-inner">
    <h1 class="display-2">${esc(c.h1)}</h1>
  </div>
</section>
<section class="section section--paper">
  <div class="container about-grid">
    <div class="about-main">
      ${paragraphs}
      <ul class="principles">${principles}</ul>
      <div class="fit-grid">
        <div class="fit-col fit-col--yes">
          <h2 class="fit-heading">${esc(c.fit.heading.split(" / ")[0])}</h3>
          <ul>${c.fit.built.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
        </div>
        <div class="fit-col fit-col--no">
          <h2 class="fit-heading">${esc(c.fit.heading.split(" / ")[1])}</h3>
          <ul>${c.fit.notFor.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
        </div>
      </div>
      <div class="about-actions">
        <a class="btn btn--secondary" href="/book/">${esc(c.cta)}</a>
        <p class="about-email">${esc(c.emailLead)} <a class="text-link" href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a></p>
      </div>
    </div>
    <aside class="about-side" aria-hidden="true">
      <div class="about-slip">
        <p class="side-label">The desk</p>
        <p class="about-slip-line">One point on a flow line. One person at the end of it.</p>
        ${stamp("stamp--size-sm stamp--static")}
      </div>
    </aside>
  </div>
</section>`;

  return layout({
    path: "/about/",
    title: c.meta.title,
    description: c.meta.description,
    body,
    og: "about",
    bodyClass: "page-about",
  });
}

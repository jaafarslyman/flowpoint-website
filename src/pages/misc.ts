import { UNSUBSCRIBE_COPY, NOT_FOUND_COPY } from "../content/pages/misc.ts";
import { CONTACT_EMAIL } from "../content/site.ts";
import { layout } from "../templates/layout.ts";
import { esc, stamp } from "../templates/ui.ts";

export function renderUnsubscribe(): string {
  const c = UNSUBSCRIBE_COPY;
  const body = `
<section class="page-hero page-hero--compact section--ink">
  <div class="container page-hero-inner">
    <h1 class="display-2">${esc(c.h1)}</h1>
    <p class="lede page-lede">${esc(c.body)}</p>
  </div>
</section>
<section class="section section--paper">
  <div class="container narrow-form">
    <div class="error-summary" role="alert" tabindex="-1" data-unsub-error hidden></div>
    <form class="unsub-form" data-unsub-form novalidate>
      <div class="field" data-field="email">
        <label for="unsub-email">${esc(c.label)}</label>
        <input id="unsub-email" name="email" type="email" autocomplete="email" inputmode="email" required maxlength="254" aria-describedby="unsub-email-error">
        <p class="field-error" id="unsub-email-error" data-error-for="email" hidden></p>
      </div>
      <div class="hp-field" aria-hidden="true">
        <label for="unsub-website">Leave this field empty</label>
        <input id="unsub-website" name="website" type="text" tabindex="-1" autocomplete="off">
      </div>
      <input type="hidden" name="startedAt" value="" data-started-at>
      <button class="btn btn--primary" type="submit">${esc(c.button)}</button>
      <p class="form-status" role="status" aria-live="polite" data-unsub-status></p>
    </form>
    <div class="success-panel" data-unsub-success hidden>
      <p class="success-text" data-unsub-success-text></p>
      <div class="success-stamp" aria-hidden="true">${stamp("stamp--size-sm stamp--static")}</div>
    </div>
    <p class="note-box">${esc(c.note)}</p>
  </div>
</section>`;

  return layout({
    path: "/unsubscribe/",
    title: c.meta.title,
    description: c.meta.description,
    body,
    noindex: true,
    script: "/src/scripts/unsubscribe.ts",
    og: "home",
    bodyClass: "page-unsubscribe",
  });
}

export function renderNotFound(): string {
  const c = NOT_FOUND_COPY;
  const links = c.links.map((l) => `<a class="btn btn--secondary" href="${l.href}">${esc(l.label)}</a>`).join("");
  const body = `
<section class="section section--paper notfound-section">
  <div class="container notfound-wrap">
    <h1 class="display-2">${esc(c.h1)}</h1>
    <p class="lede">${esc(c.body)}</p>
    <div class="notfound-actions">${links}<button class="btn btn--secondary" type="button" data-palette-open>Search pages</button></div>
    <p class="microline mono">Or write to <a class="text-link" href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>.</p>
  </div>
</section>`;

  return layout({
    path: "/404/",
    title: c.meta.title,
    description: c.meta.description,
    body,
    noindex: true,
    og: "home",
    bodyClass: "page-404",
  });
}


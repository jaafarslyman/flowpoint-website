import { CONTACT_COPY } from "../content/pages/contact.ts";
import { CONTACT_EMAIL } from "../content/site.ts";
import { layout } from "../templates/layout.ts";
import { esc, stamp } from "../templates/ui.ts";

const c = CONTACT_COPY;

export function renderContact(): string {
  const body = `
<section class="page-hero page-hero--compact section--ink">
  <div class="container page-hero-inner">
    <p class="eyebrow mono">FLOWPOINT AI / CONTACT</p>
    <h1 class="display-2">${esc(c.h1)}</h1>
    <p class="lede page-lede">${esc(c.sub)}</p>
  </div>
</section>
<section class="section section--paper">
  <div class="container contact-layout">
    <div class="contact-main">
      <div class="error-summary" role="alert" tabindex="-1" data-contact-error hidden>
        <h2 class="error-summary-title">Check these details</h2>
        <ul data-contact-error-list></ul>
      </div>
      <form class="contact-form" data-contact-form novalidate>
        <div class="field" data-field="name">
          <label for="contact-name">${esc(c.fields.name)}</label>
          <input id="contact-name" name="name" type="text" autocomplete="name" required maxlength="120" aria-describedby="contact-name-error">
          <p class="field-error" id="contact-name-error" data-error-for="name" hidden></p>
        </div>
        <div class="field" data-field="email">
          <label for="contact-email">${esc(c.fields.email)}</label>
          <input id="contact-email" name="email" type="email" autocomplete="email" inputmode="email" required maxlength="254" aria-describedby="contact-email-error">
          <p class="field-error" id="contact-email-error" data-error-for="email" hidden></p>
        </div>
        <div class="field" data-field="agency">
          <label for="contact-agency">${esc(c.fields.agency)}</label>
          <input id="contact-agency" name="agency" type="text" autocomplete="organization" maxlength="160" aria-describedby="contact-agency-error">
          <p class="field-error" id="contact-agency-error" data-error-for="agency" hidden></p>
        </div>
        <div class="field" data-field="message">
          <label for="contact-message">${esc(c.fields.message)}</label>
          <textarea id="contact-message" name="message" rows="6" required maxlength="5000" aria-describedby="contact-message-error"></textarea>
          <p class="field-error" id="contact-message-error" data-error-for="message" hidden></p>
        </div>
        <div class="hp-field" aria-hidden="true">
          <label for="contact-website">Leave this field empty</label>
          <input id="contact-website" name="website" type="text" tabindex="-1" autocomplete="off">
        </div>
        <input type="hidden" name="startedAt" value="" data-started-at>
        <p class="consent-line">${esc(c.consent.replace(/See the privacy policy\.$/, ""))}<a class="text-link" href="/privacy/">Privacy policy</a>.</p>
        <div class="contact-actions">
          <button class="btn btn--primary btn--signal" type="submit">${esc(c.button)}</button>
        </div>
        <p class="form-status" role="status" aria-live="polite" data-contact-status></p>
      </form>
      <div class="success-panel" data-contact-success hidden>
        <p class="success-text" data-contact-success-text></p>
        <div class="success-stamp" aria-hidden="true">${stamp("stamp--size-sm stamp--static")}</div>
      </div>
    </div>
    <aside class="contact-aside">
      <p class="mono label">Direct</p>
      <p class="body-large"><a class="text-link" href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a></p>
      <p>A person reads every message. Replies come from ${CONTACT_EMAIL}.</p>
      <hr class="hairline">
      <p class="mono label">Prefer to talk?</p>
      <p><a class="btn btn--outline" href="/book/">Book a call</a></p>
    </aside>
  </div>
</section>`;

  return layout({
    path: "/contact/",
    title: c.meta.title,
    description: c.meta.description,
    body,
    script: "/src/scripts/contact.ts",
    og: "home",
    bodyClass: "page-contact",
  });
}

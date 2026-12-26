import { AGENCY_SIZES, AMS_OPTIONS, BOOKING, TOOL_URL } from "../content/site.ts";
import { BOOK_COPY } from "../content/pages/book.ts";
import { layout } from "../templates/layout.ts";
import { esc, stamp } from "../templates/ui.ts";

const c = BOOK_COPY;

function errorSummary(): string {
  return `<div class="error-summary" role="alert" tabindex="-1" data-booking-error-summary hidden>
    <h2 class="error-summary-title">Check these details</h2>
    <ul data-booking-error-list></ul>
  </div>`;
}

function field(name: string, label: string, input: string): string {
  return `<div class="field" data-field="${name}">
    <label for="${name === "agency_size" ? "book-agency-size" : name === "ams" ? "book-ams" : "book-" + name}">${esc(label)}</label>
    ${input}
    <p class="field-error" id="book-${name}-error" data-error-for="${name}" hidden></p>
  </div>`;
}

export function renderBook(): string {
  const sizeOptions = AGENCY_SIZES.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join("");
  const amsOptions = AMS_OPTIONS.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join("");

  const formFields = [
    field(
      "name",
      c.fields.name,
      `<input id="book-name" name="name" type="text" autocomplete="name" required maxlength="120" aria-describedby="book-name-error">`,
    ),
    field(
      "email",
      c.fields.email,
      `<input id="book-email" name="email" type="email" autocomplete="email" inputmode="email" required maxlength="254" aria-describedby="book-email-error">`,
    ),
    field(
      "agency",
      c.fields.agency,
      `<input id="book-agency" name="agency" type="text" autocomplete="organization" required maxlength="160" aria-describedby="book-agency-error">`,
    ),
    field(
      "agency_size",
      c.fields.size,
      `<select id="book-agency-size" name="agency_size" required aria-describedby="book-agency_size-error"><option value="">Choose one</option>${sizeOptions}</select>`,
    ),
    field(
      "ams",
      c.fields.ams,
      `<select id="book-ams" name="ams" required aria-describedby="book-ams-error"><option value="">Choose one</option>${amsOptions}</select>`,
    ),
    field(
      "note",
      c.fields.note,
      `<textarea id="book-note" name="note" rows="3" maxlength="2000" aria-describedby="book-note-error"></textarea>`,
    ),
  ].join("");

  const body = `
<section class="page-hero page-hero--compact section--ink">
  <div class="container page-hero-inner">
    <h1 class="display-2">${esc(c.h1)}</h1>
    <p class="lede page-lede">${esc(c.sub)}</p>
  </div>
</section>
<section class="section section--paper booking-section">
  <div class="container booking-layout">
    <div class="booking-main">
      <ol class="booking-steps booking-steps--top" aria-label="Booking steps">
        ${c.steps
          .map(
            (step, i) =>
              `<li class="booking-step${i === 0 ? " is-current" : ""}" data-booking-step="${i + 1}"${i === 0 ? ' aria-current="step"' : ""}><span class="booking-step-num mono">${i + 1}</span><span>${esc(step)}</span></li>`,
          )
          .join("")}
      </ol>
      <p class="booking-fallback" data-booking-fallback hidden>Calendar not loading? Write to <a class="text-link" href="mailto:info@flowpoint.sbs">info@flowpoint.sbs</a> and we will book it by hand.</p>
      ${errorSummary()}

      <section class="booking-panel" data-step-panel="1" aria-labelledby="booking-pick-title">
        <h2 class="h3" id="booking-pick-title">Pick a time</h2>
        <p class="tz-line">Times shown in <span class="tz-name" data-tz-label>your local time</span>. <button class="text-link tz-change" type="button" data-tz-change aria-expanded="false" aria-controls="tz-wrap">Change</button></p>
        <div class="tz-wrap" id="tz-wrap" data-tz-wrap hidden>
          <label for="tz-select">Time zone</label>
          <div class="tz-row">
            <select id="tz-select" data-tz-select></select>
            <button class="btn btn--secondary btn--small" type="button" data-tz-apply>Use this time zone</button>
          </div>
        </div>
        <div class="calendar">
          <div class="calendar-head">
            <button class="week-btn mono" type="button" data-week-prev aria-label="Previous week">Previous</button>
            <p class="week-label mono" data-week-label aria-live="polite">Loading...</p>
            <button class="week-btn mono" type="button" data-week-next aria-label="Next week">Next</button>
          </div>
          <div class="week-strip" role="group" aria-label="Choose a day" data-week-strip></div>
          <div class="slot-area" aria-live="polite" data-slot-area>
            <p class="loading-line mono">${esc(c.states.loading)}</p>
          </div>
        </div>
        <p class="booking-empty" data-booking-empty hidden>${esc(c.states.empty)} <a class="text-link" href="/contact/">Send a note instead</a>.</p>
        <p class="booking-owner-hours mono">Owner hours: Mon to Fri, ${esc(BOOKING.openTime)} to ${esc(BOOKING.closeTime)} (${esc(BOOKING.ownerTimezone)}).</p>
        <ol class="booking-steps booking-steps--mobile" aria-hidden="true">
          ${c.steps
            .map(
              (step, i) =>
                `<li class="booking-step${i === 0 ? " is-current" : ""}" data-booking-step="${i + 1}"><span class="booking-step-num mono">${i + 1}</span><span>${esc(step)}</span></li>`,
            )
            .join("")}
        </ol>
        <div class="booking-actions booking-actions--pick">
          <button class="btn btn--primary" type="button" data-step-continue disabled>Continue</button>
        </div>
      </section>

      <form class="booking-form" data-booking-form novalidate>
        <section class="booking-panel" data-step-panel="2" aria-labelledby="booking-details-title" hidden>
          <h2 class="h3" id="booking-details-title">Your details</h2>
          <div class="form-grid">${formFields}</div>
          <div class="consent-field" data-field="consent">
            <label class="checkbox-label" for="book-consent">
              <input id="book-consent" name="consent" type="checkbox" required aria-describedby="book-consent-error">
              <span>I agree to be contacted about this booking. See the <a class="text-link" href="/privacy/">privacy policy</a>.</span>
            </label>
            <p class="field-error" id="book-consent-error" data-error-for="consent" hidden></p>
          </div>
          <div class="hp-field" aria-hidden="true">
            <label for="book-website">Leave this field empty</label>
            <input id="book-website" name="website" type="text" tabindex="-1" autocomplete="off">
          </div>
          <input type="hidden" name="startedAt" value="" data-started-at>
          <div class="booking-actions">
            <button class="btn btn--secondary" type="button" data-step-back>Back</button>
            <button class="btn btn--primary" type="submit" data-step2-continue>Continue</button>
          </div>
        </section>

        <section class="booking-panel" data-step-panel="3" aria-labelledby="booking-confirm-title" hidden>
          <h2 class="h3" id="booking-confirm-title">Confirm</h2>
          <div class="review" data-review></div>
          <div class="booking-actions booking-actions--confirm">
            <button class="btn btn--secondary" type="button" data-step2-back>Back</button>
            <button class="btn btn--primary btn--signal" type="submit" data-confirm-button>${esc(c.button)}</button>
          </div>
          <p class="form-hint">${esc(c.hint)}</p>
          <p class="booking-status" role="status" aria-live="polite" data-booking-status></p>
        </section>
      </form>
    </div>

    <aside class="booking-side" aria-label="What happens on the call">
      <div class="call-panel" data-reveal>
        <p class="side-label">What happens on the call</p>
        <p class="call-panel-lead">Bring one mailbox. We read it together, then say what we would take off your desk.</p>
        <ul class="call-panel-list">
          <li>Thirty minutes. No slides.</li>
          <li>You ask what you want. We answer plainly.</li>
          <li>You leave with a clear next step, or a clear no.</li>
        </ul>
      </div>
      <div class="ticket" data-ticket hidden>
        <p class="ticket-label">Sample data · held time</p>
        <p class="ticket-time" data-ticket-date></p>
        <p class="ticket-clock mono" data-ticket-time></p>
        <p class="ticket-tz mono" data-ticket-tz></p>
        <p class="ticket-status mono" data-ticket-status>Held while you finish</p>
        <div class="ticket-stamp" data-ticket-stamp aria-hidden="true">${stamp("stamp--size-sm")}</div>
      </div>
    </aside>
  </div>
</section>
`;

  return layout({
    path: "/book/",
    title: c.meta.title,
    description: c.meta.description,
    body,
    og: "book",
    script: "/src/scripts/book.ts",
    bodyClass: "page-book",
  });
}

export function renderBookConfirmed(): string {
  const cd = BOOK_COPY.confirmed;
  const body = `
<section class="section section--paper confirmed-section">
  <div class="container confirmed-wrap">
    <h1 class="display">${esc(cd.h1)}</h1>
    <div class="confirmed-body" data-confirmed-content>
      <p class="loading-line mono">${esc(cd.loading)}</p>
    </div>
    <div class="confirmed-actions" data-confirmed-actions hidden>
      <button class="btn btn--primary" type="button" data-download-ics>${esc(cd.addToCalendar)}</button>
      <a class="btn btn--secondary" href="/book/manage/" data-manage-link>${esc(cd.changeOrCancel)}</a>
    </div>
    <div class="confirmed-stamp" data-confirmed-stamp hidden aria-hidden="true">${stamp("stamp--size-md stamp--static")}</div>
    <p class="confirmed-tool" data-confirmed-tool hidden>
      ${esc(cd.next)}
      <a class="text-link" href="${TOOL_URL}">Start the free check</a>.
    </p>
  </div>
</section>`;

  return layout({
    path: "/book/confirmed/",
    title: cd.meta.title,
    description: cd.meta.description,
    body,
    noindex: true,
    script: "/src/scripts/confirmed.ts",
    og: "book",
    bodyClass: "page-confirmed",
  });
}

export function renderBookManage(): string {
  const m = BOOK_COPY.manage;
  const body = `
<section class="section section--paper manage-section">
  <div class="container manage-wrap">
    <h1 class="display-2">${esc(m.h1)}</h1>
    <div class="error-summary" role="alert" tabindex="-1" data-manage-error hidden></div>
    <div class="manage-body" data-manage-content>
      <p class="loading-line mono">${esc(m.loading)}</p>
    </div>
    <div class="manage-stamp" data-manage-stamp hidden aria-hidden="true">${stamp("stamp--size-sm stamp--static")}</div>
  </div>
</section>`;

  return layout({
    path: "/book/manage/",
    title: m.meta.title,
    description: m.meta.description,
    body,
    noindex: true,
    script: "/src/scripts/manage.ts",
    og: "book",
    bodyClass: "page-manage",
  });
}

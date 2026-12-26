import { WORKLOAD_CHECK_COPY } from "../content/pages/workloadCheck.ts";
import {
  US_STATES,
  WORKLOAD_AGENCY_SIZES,
  WORKLOAD_HANDLER,
  WORKLOAD_MINUTES,
  WORKLOAD_RATE_DEFAULT,
  WORKLOAD_RATE_MAX,
  WORKLOAD_RATE_MIN,
  WORKLOAD_REDO,
  WORKLOAD_REQUESTS,
  WORKLOAD_SYSTEM,
  type WorkloadOption,
} from "../shared/workload.ts";
import { layout } from "../templates/layout.ts";
import { esc } from "../templates/ui.ts";

const c = WORKLOAD_CHECK_COPY;
const TOTAL_SLIPS = 9;

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function radioOptions(name: string, options: readonly WorkloadOption[]): string {
  return options
    .map((opt, i) => {
      const id = `wc-${name}-${i}`;
      return `<label class="option" for="${id}">
          <input id="${id}" type="radio" name="${name}" value="${esc(opt.key)}">
          <span class="option-mark" aria-hidden="true"></span>
          <span class="option-label">${esc(opt.label)}</span>
        </label>`;
    })
    .join("\n");
}

function slipActions(index: number, nextLabel: string = c.tool.next, extra = ""): string {
  return `<div class="slip-actions">
        <button class="btn btn--secondary" type="button" data-workload-back${index === 0 ? " disabled" : ""}>${esc(c.tool.back)}</button>
        ${extra || `<button class="btn btn--primary" type="button" data-workload-next>${esc(nextLabel)}</button>`}
      </div>`;
}

function radioSlip(index: number, field: string, name: string, options: readonly WorkloadOption[]): string {
  const question = c.questions[field as keyof typeof c.questions];
  const hint = c.hints[field as keyof typeof c.hints];
  return `<fieldset class="slip" data-slip="${index}" data-field="${field}">
        <legend class="slip-legend">
          <h2 class="slip-q" id="wq-${field}" tabindex="-1">${esc(question)}</h2>
        </legend>
        <p class="slip-hint">${esc(hint)}</p>
        <div class="slip-options" role="none">
        ${radioOptions(name, options)}
        </div>
        <p class="field-error" data-error-for="${field}" hidden></p>
        ${slipActions(index)}
      </fieldset>`;
}

function stateSlip(index: number): string {
  const options = US_STATES.map((s) => `<option value="${esc(s.code)}">${esc(s.name)}</option>`).join("");
  return `<fieldset class="slip" data-slip="${index}" data-field="state">
        <legend class="slip-legend">
          <h2 class="slip-q" id="wq-state" tabindex="-1">${esc(c.questions.state)}</h2>
        </legend>
        <p class="slip-hint">${esc(c.hints.state)}</p>
        <div class="field slip-field" data-field="state">
          <label for="wc-state">${esc(c.tool.stateLabel)}</label>
          <select id="wc-state" name="state" autocomplete="address-level1" required aria-describedby="wc-state-error">
            <option value="">${esc(c.tool.statePlaceholder)}</option>
            ${options}
          </select>
          <p class="field-error" id="wc-state-error" data-error-for="state" hidden></p>
        </div>
        ${slipActions(index)}
      </fieldset>`;
}

function rateSlip(index: number): string {
  return `<fieldset class="slip" data-slip="${index}" data-field="rate">
        <legend class="slip-legend">
          <h2 class="slip-q" id="wq-rate" tabindex="-1">${esc(c.questions.rate)}</h2>
        </legend>
        <p class="slip-hint">${esc(c.hints.rate)}</p>
        <div class="field slip-field rate-field" data-field="rate">
          <label for="wc-rate">${esc(c.tool.rateLabel)}</label>
          <div class="rate-input-wrap">
            <span class="rate-affix mono" aria-hidden="true">$</span>
            <input id="wc-rate" name="rate" type="number" inputmode="decimal" min="${WORKLOAD_RATE_MIN}" max="${WORKLOAD_RATE_MAX}" step="1" value="${WORKLOAD_RATE_DEFAULT}" required aria-describedby="wc-rate-note wc-rate-error">
            <span class="rate-affix rate-affix--suffix mono" aria-hidden="true">/ hour</span>
          </div>
          <p class="form-hint" id="wc-rate-note">${esc(c.tool.rateRangeNote)}</p>
          <p class="field-error" id="wc-rate-error" data-error-for="rate" hidden></p>
        </div>
        ${slipActions(index)}
      </fieldset>`;
}

function emailSlip(index: number): string {
  return `<fieldset class="slip" data-slip="${index}" data-field="email">
        <legend class="slip-legend">
          <h2 class="slip-q" id="wq-email" tabindex="-1">${esc(c.questions.email)}</h2>
        </legend>
        <p class="slip-hint">${esc(c.tool.emailIntro)}</p>
        <div class="field slip-field" data-field="email">
          <label for="wc-email">${esc(c.tool.emailLabel)}</label>
          <input id="wc-email" name="email" type="email" autocomplete="email" inputmode="email" maxlength="254" required aria-describedby="wc-email-note wc-email-error">
          <p class="field-error" id="wc-email-error" data-error-for="email" hidden></p>
        </div>
        <p class="email-note" id="wc-email-note">${esc(c.tool.emailNote)}</p>
        <div class="consent-field" data-field="consent">
          <label class="checkbox-label" for="wc-consent">
            <input id="wc-consent" name="consent" type="checkbox" value="true" required aria-describedby="wc-consent-error">
            <span>${esc(c.tool.consentText)} <a class="text-link" href="/privacy/">Privacy policy</a>.</span>
          </label>
          <p class="field-error" id="wc-consent-error" data-error-for="consent" hidden>${esc(c.tool.consentError)}</p>
        </div>
        <p class="slip-storage">${esc(c.tool.storageNote)}</p>
        ${slipActions(
          index,
          c.tool.submit,
          `<button class="btn btn--primary" type="submit" data-workload-submit>${esc(c.tool.submit)}</button>`,
        )}
        <p class="form-status" role="status" aria-live="polite" data-workload-status></p>
      </fieldset>`;
}

function renderTool(): string {
  const rows = c.receipt.rows;
  return `<div class="workload-tool" data-workload>
      <noscript><p class="note-box">${esc(c.tool.noscriptBefore)}<a class="text-link" href="mailto:info@flowpoint.sbs">info@flowpoint.sbs</a>${esc(c.tool.noscriptAfter)}</p></noscript>
      <div class="workload-deck" data-workload-deck>
        <div class="workload-deck-head" hidden>
          <p class="mono-num workload-count" data-workload-counter aria-live="polite">${pad(1)} / ${pad(TOTAL_SLIPS)}</p>
          <div class="workload-progress" role="progressbar" aria-label="Check progress" aria-valuemin="1" aria-valuemax="${TOTAL_SLIPS}" aria-valuenow="1" data-workload-progress><span></span></div>
        </div>
        <div class="error-summary" role="alert" tabindex="-1" data-workload-error hidden>
          <h2 class="error-summary-title">${esc(c.tool.errorTitle)}</h2>
          <ul data-workload-error-list></ul>
        </div>
        <p class="visually-hidden" role="status" aria-live="polite" data-workload-announce></p>
        <form class="workload-form" data-workload-form action="/api/workload" method="post" novalidate>
          <input type="hidden" name="lead_token" value="" data-lead-token>
          <div class="hp-field" aria-hidden="true">
            <label for="wc-website">Leave this field empty</label>
            <input id="wc-website" name="website" type="text" tabindex="-1" autocomplete="off">
          </div>
          <input type="hidden" name="startedAt" value="" data-started-at>
          ${radioSlip(0, "requests", "requests", WORKLOAD_REQUESTS)}
          ${radioSlip(1, "minutes", "minutes", WORKLOAD_MINUTES)}
          ${radioSlip(2, "redo", "redo", WORKLOAD_REDO)}
          ${radioSlip(3, "handler", "handler", WORKLOAD_HANDLER)}
          ${radioSlip(4, "system", "system", WORKLOAD_SYSTEM)}
          ${radioSlip(5, "agency_size", "agency_size", WORKLOAD_AGENCY_SIZES.map((label, i) => ({ key: label, label })))}
          ${stateSlip(6)}
          ${rateSlip(7)}
          ${emailSlip(8)}
        </form>
      </div>
      <section class="receipt" data-workload-receipt hidden tabindex="-1" aria-labelledby="receipt-title">
        <p class="receipt-kicker">${esc(c.receipt.kicker)}</p>
        <h2 class="receipt-title" id="receipt-title">${esc(c.receipt.title)}</h2>
        <p class="receipt-headline"><span class="receipt-cost mono-num" data-receipt-cost data-countup="0">$0</span><span class="receipt-unit">${esc(c.receipt.perMonth)}</span></p>
        <p class="receipt-week">${esc(c.receipt.weekPrefix)} <span class="mono-num" data-receipt-weekly data-countup="0">0.0</span> ${esc(c.receipt.weekSuffix)}.</p>
        <dl class="receipt-rows">
          <div class="receipt-row"><dt>${esc(rows.requests)}</dt><dd class="mono-num" data-receipt-requests></dd></div>
          <div class="receipt-row"><dt>${esc(rows.minutes)}</dt><dd class="mono-num" data-receipt-minutes></dd></div>
          <div class="receipt-row"><dt>${esc(rows.redo)}</dt><dd class="mono-num" data-receipt-redo></dd></div>
          <div class="receipt-row"><dt>${esc(rows.weekly)}</dt><dd class="mono-num" data-receipt-weekly-row></dd></div>
          <div class="receipt-row"><dt>${esc(rows.monthly)}</dt><dd class="mono-num" data-receipt-monthly data-countup="0">0</dd></div>
        </dl>
        <div class="receipt-formula">
          <p class="receipt-formula-label">${esc(c.receipt.formulaLabel)}</p>
          <p class="mono-num" data-receipt-formula="0"></p>
          <p class="mono-num" data-receipt-formula="1"></p>
          <p class="mono-num" data-receipt-formula="2"></p>
        </div>
        <p class="receipt-estimate">${esc(c.receipt.estimate)}</p>
        <p class="receipt-sent mono-num" data-receipt-sent></p>
        <p class="receipt-note">Certificates are usually the smallest part of an agency's service inbox. On a call we measure the whole inbox, not just certificates.</p>
        <p class="receipt-next"><a class="btn btn--primary" href="/book/">${esc(c.receipt.book)}</a></p>
        <p class="receipt-legal">FlowPoint AI. <a class="text-link" href="/privacy/">Privacy policy</a>.</p>
      </section>
    </div>`;
}

export function renderWorkloadCheck(): string {
  const body = `
<section class="page-hero section--ink workload-hero">
  <div class="container page-hero-inner">
    <h1 class="display-2">${esc(c.h1)}</h1>
    <p class="lede page-lede">${esc(c.lede)}</p>
  </div>
</section>
<section class="section section--paper workload-page">
  <div class="container">
    ${renderTool()}
    <div class="workload-notes">
      <details class="workload-note">
        <summary>${esc(c.notes.notHeading)}</summary>
        <p>${esc(c.notes.notText)}</p>
      </details>
      <details class="workload-note">
        <summary>${esc(c.notes.answersHeading)}</summary>
        <p>${esc(c.notes.answersText)} <a class="text-link" href="/privacy/">Privacy policy</a>.</p>
      </details>
    </div>
  </div>
</section>`;

  return layout({
    path: "/workload-check/",
    title: c.meta.title,
    description: c.meta.description,
    body,
    script: "/src/scripts/workload.ts",
    og: "workload-check",
    bodyClass: "page-workload",
  });
}
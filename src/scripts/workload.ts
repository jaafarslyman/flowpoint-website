// Certificate Workload Check: one slip per screen, back at every step, result receipt.
// Answers stay in the DOM (memory) only while the page is open: no localStorage, no cookies.
// No analytics, no third-party requests.

import { WORKLOAD_CHECK_COPY } from "../content/pages/workloadCheck.ts";
import {
  WORKLOAD_LEAD_TOKEN_RE,
  WORKLOAD_RATE_DEFAULT,
  WORKLOAD_RATE_MAX,
  WORKLOAD_RATE_MIN,
  calculateWorkload,
  formatCost,
  formatCount,
  formatHours,
  formulaLines,
  type WorkloadAnswers,
  type WorkloadNumbers,
} from "../shared/workload.ts";

const c = WORKLOAD_CHECK_COPY;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const COUNT_MS = 720;

interface WorkloadResponse {
  ok?: boolean;
  emailed?: boolean;
  result?: WorkloadNumbers;
  error?: string;
  fields?: Record<string, string>;
}

function start(): void {
  const root = document.querySelector<HTMLElement>("[data-workload]");
  if (!root) return;
  const deck = root.querySelector<HTMLElement>("[data-workload-deck]");
  const form = root.querySelector<HTMLFormElement>("[data-workload-form]");
  const receipt = root.querySelector<HTMLElement>("[data-workload-receipt]");
  const counter = root.querySelector<HTMLElement>("[data-workload-counter]");
  const progress = root.querySelector<HTMLElement>("[data-workload-progress]");
  const progressFill = progress?.querySelector<HTMLElement>("span") ?? null;
  const errorBox = root.querySelector<HTMLElement>("[data-workload-error]");
  const errorList = root.querySelector<HTMLElement>("[data-workload-error-list]");
  const announce = root.querySelector<HTMLElement>("[data-workload-announce]");
  const status = root.querySelector<HTMLElement>("[data-workload-status]");
  const submitButton = root.querySelector<HTMLButtonElement>("[data-workload-submit]");
  if (!deck || !form || !receipt || !counter || !progress || !progressFill || !errorBox || !errorList || !announce || !status || !submitButton) {
    return;
  }

  const slips = Array.from(form.querySelectorAll<HTMLElement>("[data-slip]")).sort(
    (a, b) => Number(a.dataset.slip) - Number(b.dataset.slip),
  );
  if (slips.length === 0) return;
  // Progressive enhancement: the static HTML shows every slip on one page. Once the
  // script runs, the deck becomes one-slip-at-a-time and the counter appears.
  root.dataset.enhanced = "true";
  const deckHead = root.querySelector<HTMLElement>(".workload-deck-head");
  if (deckHead) deckHead.hidden = false;
  const total = slips.length;
  let current = 0;
  let submitting = false;

  const pad = (n: number): string => String(n).padStart(2, "0");

  // Fallback if main.ts did not set the start time yet.
  const startedInput = form.querySelector<HTMLInputElement>("[data-started-at]");
  if (startedInput && !startedInput.value) startedInput.value = String(Date.now());

  /* Optional lead token from ?l=TOKEN. Invalid values are ignored. */
  const leadInput = form.querySelector<HTMLInputElement>("[data-lead-token]");
  if (leadInput) {
    try {
      const token = new URL(window.location.href).searchParams.get("l") ?? "";
      if (WORKLOAD_LEAD_TOKEN_RE.test(token)) leadInput.value = token;
    } catch {
      /* keep the empty value */
    }
  }

  const getRadio = (name: string): HTMLInputElement | null =>
    form.querySelector<HTMLInputElement>(`input[type="radio"][name="${name}"]:checked`);

  const getValue = (name: string): string => {
    const field = form.elements.namedItem(name);
    if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement) return field.value.trim();
    return "";
  };

  /* ---------- errors ---------- */

  const clearErrors = (): void => {
    errorBox.hidden = true;
    errorList.textContent = "";
    form.querySelectorAll<HTMLElement>("[data-error-for]").forEach((node) => {
      node.hidden = true;
      node.textContent = "";
    });
    form.querySelectorAll<HTMLElement>(".slip-field, .field").forEach((node) => node.classList.remove("field--error"));
    form.querySelectorAll<HTMLElement>("[aria-invalid]").forEach((node) => node.removeAttribute("aria-invalid"));
    status.textContent = "";
    status.classList.remove("is-error");
  };

  const clearFieldError = (name: string): void => {
    form.querySelectorAll<HTMLElement>(`[data-error-for="${name}"]`).forEach((node) => {
      node.hidden = true;
      node.textContent = "";
    });
    form.querySelectorAll<HTMLElement>(`[data-field="${name}"]`).forEach((node) => node.classList.remove("field--error"));
    if (errorBox && !errorBox.hidden) {
      errorBox.hidden = true;
      errorList.textContent = "";
    }
    status.textContent = "";
    status.classList.remove("is-error");
  };

  const showErrors = (entries: { field: string; message: string; targetId: string }[]): void => {
    if (entries.length === 0) return;
    clearErrors();
    for (const entry of entries) {
      const errorEl = form.querySelector<HTMLElement>(`[data-error-for="${entry.field}"]`);
      if (errorEl) {
        errorEl.textContent = entry.message;
        errorEl.hidden = false;
      }
      const fieldWrap = form.querySelector<HTMLElement>(`[data-field="${entry.field}"]`);
      if (fieldWrap && fieldWrap.classList.contains("slip-field")) fieldWrap.classList.add("field--error");
      const target = document.getElementById(entry.targetId);
      if (target instanceof HTMLInputElement || target instanceof HTMLSelectElement) {
        target.setAttribute("aria-invalid", "true");
      }
    }
    for (const entry of entries) {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = `#${entry.targetId}`;
      a.textContent = entry.message;
      a.addEventListener("click", (event) => {
        event.preventDefault();
        const target = document.getElementById(entry.targetId);
        if (target instanceof HTMLElement) target.focus();
      });
      li.append(a);
      errorList.append(li);
    }
    errorBox.hidden = false;
    errorBox.focus();
  };

  /* ---------- steps ---------- */

  const paintStep = (index: number): void => {
    slips.forEach((slip, i) => {
      slip.hidden = i !== index;
    });
    counter.textContent = `${pad(index + 1)} / ${pad(total)}`;
    progress.setAttribute("aria-valuemin", "1");
    progress.setAttribute("aria-valuemax", String(total));
    progress.setAttribute("aria-valuenow", String(index + 1));
    progressFill.style.transform = `scaleX(${(index + 1) / total})`;
  };

  const focusHeading = (slip: HTMLElement): void => {
    const heading = slip.querySelector<HTMLElement>("h2, .slip-q");
    if (heading) {
      try {
        heading.focus({ preventScroll: false });
      } catch {
        heading.focus();
      }
    }
  };

  const showStep = (index: number, focus: boolean): void => {
    const next = Math.max(0, Math.min(total - 1, index));
    if (focus) clearErrors();
    current = next;
    paintStep(current);
    if (focus) focusHeading(slips[current]);
  };

  const validateSlip = (slip: HTMLElement): boolean => {
    const field = slip.dataset.field ?? "";
    if (field === "requests" || field === "minutes" || field === "redo" || field === "handler" || field === "system" || field === "agency_size") {
      if (!getRadio(field)) {
        const first = slip.querySelector<HTMLInputElement>('input[type="radio"]');
        showErrors([{ field, message: c.tool.chooseError, targetId: first?.id ?? `wq-${field}` }]);
        return false;
      }
      return true;
    }
    if (field === "state") {
      const value = getValue("state");
      if (!value) {
        showErrors([{ field: "state", message: c.tool.stateError, targetId: "wc-state" }]);
        return false;
      }
      return true;
    }
    if (field === "rate") {
      const rate = Number(getValue("rate"));
      if (!Number.isFinite(rate) || rate < WORKLOAD_RATE_MIN || rate > WORKLOAD_RATE_MAX) {
        showErrors([{ field: "rate", message: c.tool.rateError, targetId: "wc-rate" }]);
        return false;
      }
      return true;
    }
    return true;
  };

  form.addEventListener("click", (event) => {
    const target = event.target as HTMLElement | null;
    const nextBtn = target?.closest<HTMLButtonElement>("[data-workload-next]");
    if (nextBtn) {
      if (validateSlip(slips[current])) showStep(current + 1, true);
      return;
    }
    const backBtn = target?.closest<HTMLButtonElement>("[data-workload-back]");
    if (backBtn) {
      if (!backBtn.disabled) showStep(current - 1, true);
    }
  });

  form.querySelectorAll<HTMLInputElement>("input[type='radio']").forEach((input) => {
    input.addEventListener("change", () => clearFieldError(input.name));
  });
  form.querySelectorAll<HTMLInputElement | HTMLSelectElement>("input:not([type='radio']), select").forEach((input) => {
    input.addEventListener("input", () => clearFieldError(input.name));
  });

  /* ---------- count-up (disabled for reduced motion) ---------- */

  const reducedMotion = (): boolean => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const animateNumber = (node: HTMLElement, target: number, format: (n: number) => string): void => {
    if (reducedMotion() || target === 0) {
      node.textContent = format(target);
      return;
    }
    const start = performance.now();
    const tick = (now: number): void => {
      const t = Math.min(1, (now - start) / COUNT_MS);
      const eased = 1 - Math.pow(1 - t, 3);
      node.textContent = format(target * eased);
      if (t < 1) {
        window.requestAnimationFrame(tick);
      } else {
        node.textContent = format(target);
      }
    };
    window.requestAnimationFrame(tick);
  };

  /* ---------- receipt ---------- */

  const setText = (selector: string, text: string): void => {
    const node = receipt.querySelector<HTMLElement>(selector);
    if (node) node.textContent = text;
  };

  const showReceipt = (email: string, emailed: boolean): void => {
    const answers: WorkloadAnswers = {
      requests: getRadio("requests")?.value ?? "",
      minutes: getRadio("minutes")?.value ?? "",
      redo: getRadio("redo")?.value ?? "",
      handler: getRadio("handler")?.value ?? "",
      system: getRadio("system")?.value ?? "",
    };
    const rate = Number(getValue("rate")) || WORKLOAD_RATE_DEFAULT;
    const result = calculateWorkload(answers, rate);
    const formula = formulaLines(result, rate);

    setText("[data-receipt-requests]", formatCount(result.requests));
    setText("[data-receipt-minutes]", `${formatCount(result.minutes)} min`);
    setText("[data-receipt-redo]", `${formatHours(result.redoWeekly)} hrs`);
    setText("[data-receipt-weekly-row]", `${formatHours(result.weekly)} hrs`);
    formula.forEach((line, i) => setText(`[data-receipt-formula="${i}"]`, line));

    const costNode = receipt.querySelector<HTMLElement>("[data-receipt-cost]");
    const weeklyNode = receipt.querySelector<HTMLElement>("[data-receipt-weekly]");
    const monthlyNode = receipt.querySelector<HTMLElement>("[data-receipt-monthly]");
    if (costNode) animateNumber(costNode, result.cost, (n) => formatCost(n));
    if (weeklyNode) animateNumber(weeklyNode, result.weekly, (n) => formatHours(n));
    if (monthlyNode) animateNumber(monthlyNode, result.monthly, (n) => formatHours(n));

    // Under $150 a month, the hours are the main figure and the dollars are secondary.
    receipt.classList.toggle("is-hours-led", result.cost < 150);

    const sentNode = receipt.querySelector<HTMLElement>("[data-receipt-sent]");
    if (sentNode) {
      sentNode.textContent = emailed ? `${c.receipt.sentPrefix} ${email}.` : c.receipt.notSent;
      sentNode.classList.toggle("is-note", !emailed);
    }

    const legacyIds = form.querySelectorAll<HTMLInputElement>("input[type='radio'], input[type='checkbox'], input[type='email'], input[type='number'], select");
    legacyIds.forEach((el) => el.blur());

    deck.hidden = true;
    receipt.hidden = false;
    root.dataset.state = "result";
    const hoursLine = `about ${formatHours(result.weekly)} hours each week`;
    announce.textContent = result.cost < 150
      ? `Estimate: ${hoursLine}, ${formatCost(result.cost)} per month. ${emailed ? `Receipt sent to ${email}.` : "The receipt email could not be sent."}`
      : `Estimate: ${formatCost(result.cost)} per month, ${hoursLine}. ${emailed ? `Receipt sent to ${email}.` : "The receipt email could not be sent."}`;
    receipt.focus();
  };

  const fieldMessage = (field: string): string => {
    switch (field) {
      case "email":
        return c.tool.emailError;
      case "consent":
        return c.tool.consentError;
      case "rate":
        return c.tool.rateError;
      case "state":
        return c.tool.stateError;
      default:
        return c.tool.chooseError;
    }
  };

  const targetIdFor = (field: string): string => {
    if (field === "email") return "wc-email";
    if (field === "consent") return "wc-consent";
    if (field === "rate") return "wc-rate";
    if (field === "state") return "wc-state";
    if (field === "agency_size") return "wc-agency_size-0";
    const first = document.querySelector<HTMLInputElement>(`input[type="radio"][name="${field}"]`);
    return first?.id ?? `wq-${field}`;
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submitting) return;
    clearErrors();

    const email = getValue("email");
    const consentBox = form.querySelector<HTMLInputElement>("#wc-consent");
    const consent = Boolean(consentBox?.checked);
    const entries: { field: string; message: string; targetId: string }[] = [];
    if (!EMAIL_RE.test(email) || email.length > 254) {
      entries.push({ field: "email", message: c.tool.emailError, targetId: "wc-email" });
    }
    if (!consent) {
      entries.push({ field: "consent", message: c.tool.consentError, targetId: "wc-consent" });
    }
    if (entries.length > 0) {
      showErrors(entries);
      return;
    }

    const payload = {
      email,
      answers: {
        requests: getRadio("requests")?.value ?? "",
        minutes: getRadio("minutes")?.value ?? "",
        redo: getRadio("redo")?.value ?? "",
        handler: getRadio("handler")?.value ?? "",
        system: getRadio("system")?.value ?? "",
      },
      agency_size: getRadio("agency_size")?.value ?? "",
      state: getValue("state"),
      rate: Number(getValue("rate")) || WORKLOAD_RATE_DEFAULT,
      consent: true,
      lead_token: leadInput?.value ?? "",
      website: getValue("website"),
      startedAt: Number(getValue("startedAt")) || 0,
    };

    submitting = true;
    submitButton.disabled = true;
    const submitLabel = submitButton.textContent;
    submitButton.textContent = c.tool.sending;
    status.textContent = c.tool.sendingStatus;
    status.classList.remove("is-error");

    try {
      const res = await fetch("/api/workload", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as WorkloadResponse;
      if (res.ok && data.ok) {
        submitting = false;
        showReceipt(email, Boolean(data.emailed));
        return;
      }
      submitting = false;
      submitButton.disabled = false;
      submitButton.textContent = submitLabel;
      status.textContent = "";
      if (res.status === 400 && data.error === "validation" && data.fields) {
        const serverEntries = Object.keys(data.fields).map((field) => ({
          field,
          message: fieldMessage(field),
          targetId: targetIdFor(field),
        }));
        // Make sure the slip that holds the rejected field is visible before focusing it.
        const firstField = serverEntries[0]?.field ?? "";
        const slipIndex = slips.findIndex(
          (s) => s.dataset.field === firstField || (firstField === "consent" && s.dataset.field === "email"),
        );
        if (slipIndex >= 0) showStep(slipIndex, false);
        showErrors(serverEntries);
        return;
      }
      status.classList.add("is-error");
      if (res.status === 429) status.textContent = c.tool.rateLimitedError;
      else if (res.status === 400) status.textContent = c.tool.badRequestError;
      else status.textContent = c.tool.loadError;
    } catch {
      submitting = false;
      submitButton.disabled = false;
      submitButton.textContent = submitLabel;
      status.classList.add("is-error");
      status.textContent = c.tool.loadError;
    }
  });

  paintStep(0);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", start);
} else {
  start();
}

import { UNSUBSCRIBE_COPY } from "../content/pages/misc.ts";
import { stampLand } from "./motion.ts";

const c = UNSUBSCRIBE_COPY;

function start(): void {
  const form = document.querySelector<HTMLFormElement>("[data-unsub-form]");
  const errorBox = document.querySelector<HTMLElement>("[data-unsub-error]");
  const status = document.querySelector<HTMLElement>("[data-unsub-status]");
  const success = document.querySelector<HTMLElement>("[data-unsub-success]");
  const successText = document.querySelector<HTMLElement>("[data-unsub-success-text]");
  const stampBox = success?.querySelector<HTMLElement>(".success-stamp");
  if (!form || !errorBox || !status || !success || !successText) return;

  const fieldError = form.querySelector<HTMLElement>("[data-error-for='email']");
  const emailInput = form.querySelector<HTMLInputElement>("#unsub-email");
  const button = form.querySelector<HTMLButtonElement>("button[type='submit']");
  let submitting = false;

  // Prefill the address from ?email= when the link comes from an email.
  if (emailInput) {
    try {
      const prefill = (new URL(window.location.href).searchParams.get("email") ?? "").trim();
      if (prefill.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(prefill)) emailInput.value = prefill;
    } catch {
      /* no prefill */
    }
  }

  const showError = (text: string, field = false): void => {
    if (fieldError) {
      fieldError.textContent = field ? text : "";
      fieldError.hidden = !field;
    }
    if (emailInput) {
      if (field) emailInput.setAttribute("aria-invalid", "true");
      else emailInput.removeAttribute("aria-invalid");
    }
    errorBox.textContent = field ? text : "";
    errorBox.hidden = !field;
    status.textContent = field ? "" : text;
    status.classList.toggle("is-error", !field);
    if (field) errorBox.focus();
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submitting) return;
    if (!emailInput || !button) return;
    const email = emailInput.value.trim();
    errorBox.hidden = true;
    status.textContent = "";
    status.classList.remove("is-error");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      showError(c.invalid, true);
      return;
    }
    submitting = true;
    button.disabled = true;
    status.textContent = "Working...";
    const websiteField = form.elements.namedItem("website");
    const startedField = form.elements.namedItem("startedAt");
    try {
      const res = await fetch("/api/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          email,
          website: websiteField instanceof HTMLInputElement ? websiteField.value : "",
          startedAt: startedField instanceof HTMLInputElement ? Number(startedField.value) : 0,
        }),
      });
      if (res.ok) {
        form.hidden = true;
        success.hidden = false;
        successText.textContent = c.success.replace("{email}", email);
        successText.setAttribute("tabindex", "-1");
        successText.focus();
        if (stampBox) stampLand(stampBox);
        return;
      }
      submitting = false;
      button.disabled = false;
      showError(c.error);
    } catch {
      submitting = false;
      button.disabled = false;
      showError(c.error);
    }
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", start);
} else {
  start();
}

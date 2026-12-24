import { CONTACT_COPY } from "../content/pages/contact.ts";
import { stampLand } from "./motion.ts";

const c = CONTACT_COPY;

function start(): void {
  const form = document.querySelector<HTMLFormElement>("[data-contact-form]");
  const errorBox = document.querySelector<HTMLElement>("[data-contact-error]");
  const errorList = document.querySelector<HTMLElement>("[data-contact-error-list]");
  const status = document.querySelector<HTMLElement>("[data-contact-status]");
  const success = document.querySelector<HTMLElement>("[data-contact-success]");
  const successText = document.querySelector<HTMLElement>("[data-contact-success-text]");
  const stampBox = success?.querySelector<HTMLElement>(".success-stamp");
  if (!form || !errorBox || !errorList || !status || !success || !successText) return;

  let submitting = false;
  const fieldMessages: Record<string, string> = {
    name: c.errors.name,
    email: c.errors.email,
    agency: "Keep the agency name under 160 characters.",
    message: c.errors.message,
  };
  const fieldLabels: Record<string, string> = {
    name: c.fields.name,
    email: c.fields.email,
    agency: "Agency",
    message: c.fields.message,
  };
  const inputId: Record<string, string> = {
    name: "contact-name",
    email: "contact-email",
    agency: "contact-agency",
    message: "contact-message",
  };

  const clearErrors = (): void => {
    errorBox.hidden = true;
    errorList.textContent = "";
    form.querySelectorAll<HTMLElement>("[data-error-for]").forEach((node) => {
      node.hidden = true;
      node.textContent = "";
    });
    form.querySelectorAll<HTMLElement>("[data-field]").forEach((node) => node.classList.remove("field--error"));
    form.querySelectorAll<HTMLElement>("[aria-invalid]").forEach((node) => node.removeAttribute("aria-invalid"));
    status.textContent = "";
    status.classList.remove("is-error");
  };

  const showErrors = (errors: Record<string, string>): void => {
    clearErrors();
    const keys = Object.keys(errors);
    for (const key of keys) {
      const message = fieldMessages[key] || "Check this field.";
      const errorEl = form.querySelector<HTMLElement>(`[data-error-for="${key}"]`);
      if (errorEl) {
        errorEl.textContent = message;
        errorEl.hidden = false;
      }
      form.querySelector<HTMLElement>(`[data-field="${key}"]`)?.classList.add("field--error");
      form.querySelector<HTMLElement>(`#${inputId[key] ?? ""}`)?.setAttribute("aria-invalid", "true");
    }
    errorList.textContent = "";
    for (const key of keys) {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = `#${inputId[key] ?? "contact-name"}`;
      a.textContent = `${fieldLabels[key] || "Field"}: ${fieldMessages[key] || "Check this field."}`;
      a.addEventListener("click", (event) => {
        event.preventDefault();
        form.querySelector<HTMLElement>(`#${inputId[key] ?? ""}`)?.focus();
      });
      li.append(a);
      errorList.append(li);
    }
    errorBox.hidden = false;
    errorBox.focus();
  };

  const getValue = (name: string): string => {
    const field = form.elements.namedItem(name);
    return field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement ? field.value : "";
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submitting) return;
    clearErrors();
    const values = {
      name: getValue("name").trim(),
      email: getValue("email").trim(),
      agency: getValue("agency").trim(),
      message: getValue("message").trim(),
    };
    const errors: Record<string, string> = {};
    if (!values.name) errors.name = c.errors.name;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email)) errors.email = c.errors.email;
    if (values.agency.length > 160) errors.agency = "Keep the agency name under 160 characters.";
    if (!values.message) errors.message = c.errors.message;
    if (Object.keys(errors).length > 0) {
      showErrors(errors);
      return;
    }
    submitting = true;
    const button = form.querySelector<HTMLButtonElement>("button[type='submit']");
    if (button) button.disabled = true;
    status.textContent = "Sending...";
    const website = getValue("website");
    const startedAt = getValue("startedAt");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ ...values, website, startedAt: Number(startedAt) }),
      });
      if (res.ok) {
        form.hidden = true;
        success.hidden = false;
        successText.textContent = c.success.replace("{email}", values.email);
        if (stampBox) stampLand(stampBox);
        successText.setAttribute("tabindex", "-1");
        successText.focus();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { error?: string; fields?: Record<string, string> };
      submitting = false;
      if (button) button.disabled = false;
      if (res.status === 400 && data.error === "validation" && data.fields) {
        showErrors(data.fields);
        return;
      }
      status.textContent = c.error;
      status.classList.add("is-error");
    } catch {
      submitting = false;
      if (button) button.disabled = false;
      status.textContent = c.error;
      status.classList.add("is-error");
    }
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", start);
} else {
  start();
}

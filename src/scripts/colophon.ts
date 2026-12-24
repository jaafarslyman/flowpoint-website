import { COLOPHON_COPY } from "../content/pages/misc.ts";
import { showToast } from "./motion.ts";

function start(): void {
  const button = document.querySelector<HTMLButtonElement>("[data-copy-brief]");
  if (!button) return;
  button.addEventListener("click", async () => {
    const original = button.textContent;
    button.disabled = true;
    try {
      const res = await fetch("/design.md", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard not available");
      await navigator.clipboard.writeText(text);
      showToast(COLOPHON_COPY.copied);
      button.textContent = COLOPHON_COPY.copied;
      window.setTimeout(() => {
        button.textContent = original;
      }, 1800);
    } catch {
      showToast(COLOPHON_COPY.copyError, 4000);
    } finally {
      button.disabled = false;
    }
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", start);
} else {
  start();
}

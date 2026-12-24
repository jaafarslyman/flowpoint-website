import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { Flip } from "gsap/Flip";

gsap.registerPlugin(ScrollTrigger, SplitText, Flip);

export { gsap, ScrollTrigger, SplitText, Flip };

// Mirrors the CSS tokens in src/styles/tokens.css.
export const DUR = { 1: 0.12, 2: 0.24, 3: 0.42, 4: 0.72 } as const;
export const EASE = { out: "power3.out", inOut: "power2.inOut" } as const;

export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Land the APPROVED stamp: scale, rotation, one-frame ink bloom (CSS) and a tiny
 * desktop-only shake. Reduced motion gets the final state instantly.
 */
export function stampLand(container: HTMLElement | null, options: { shake?: boolean } = {}): void {
  if (!container) return;
  const stamp = container.classList.contains("stamp")
    ? container
    : container.querySelector<HTMLElement>(".stamp");
  if (!stamp) return;

  if (prefersReducedMotion()) {
    container.classList.add("is-landed");
    stamp.style.opacity = "1";
    stamp.style.visibility = "visible";
    stamp.style.transform = "rotate(-6deg)";
    return;
  }

  stamp.classList.add("is-landing");
  const tl = gsap.timeline({
    onComplete: () => {
      stamp.classList.remove("is-landing");
      container.classList.add("is-landed");
    },
  });
  // Shake block below overrides onComplete with matchMedia cleanup; final class is set first.
  const finish = () => {
    stamp.classList.remove("is-landing");
    container.classList.add("is-landed");
  };
  tl.fromTo(
    stamp,
    { autoAlpha: 0, scale: 2, rotate: -16 },
    { autoAlpha: 1, scale: 1, rotate: -6, duration: DUR[4], ease: "back.out(1.7)" },
  );

  if (options.shake !== false) {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 720px) and (prefers-reduced-motion: no-preference)", () => {
      const main = document.querySelector<HTMLElement>("main");
      if (!main) return;
      tl.to(main, { y: 1.5, duration: 0.045, yoyo: true, repeat: 3, ease: "none" }, "-=0.3").set(main, {
        y: 0,
      });
    });
    tl.eventCallback("onComplete", () => {
      finish();
      mm.revert();
    });
  }
}

let toastTimer = 0;
export function showToast(message: string, ms = 2600): void {
  const toast = document.querySelector<HTMLElement>("[data-toast]");
  if (!toast) return;
  toast.textContent = message;
  toast.hidden = false;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.hidden = true;
  }, ms);
}

/** Small DOM helper. All dynamic strings are inserted with textContent. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

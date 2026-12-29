import { chromium } from "playwright";
const browser = await chromium.launch({ args: ["--no-sandbox","--disable-dev-shm-usage","--disable-gpu"] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.goto("https://flowpoint-ai-34xv5f.freebuff.site/", { waitUntil: "networkidle" });
await page.locator("[data-menu-toggle]").click();
await page.waitForTimeout(300);
const out = await page.evaluate(() => {
  const menu = document.querySelector("[data-mobile-menu]");
  const cs = getComputedStyle(menu);
  const rules = [];
  for (const sheet of document.styleSheets) {
    let list; try { list = sheet.cssRules; } catch { continue; }
    const walk = (rs, media) => {
      for (const r of rs) {
        if (r.cssRules && media !== undefined) walk(r.cssRules, media);
        else if (r.selectorText && r.selectorText.includes("mobile-menu")) {
          rules.push({ media: media || "none", sel: r.selectorText, css: r.style.cssText.slice(0, 300) });
        }
      }
    };
    walk(list, undefined);
  }
  return {
    pos: cs.position, top: cs.top, bottom: cs.bottom, height: cs.height, maxHeight: cs.maxHeight,
    inset: cs.inset, transform: cs.transform, contain: cs.contain,
    innerH: window.innerHeight, rules
  };
});
console.log(JSON.stringify(out, null, 1));
await browser.close();

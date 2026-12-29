import { chromium } from "playwright";
const browser = await chromium.launch({ args: ["--no-sandbox","--disable-dev-shm-usage","--disable-gpu"] });
const out = [];
for (const [pagePath, tone] of [["/", "light"], ["/workload-check/", "dark"]]) {
  for (const w of [390, 360]) {
    const page = await browser.newPage({ viewport: { width: w, height: 844 } });
    await page.goto("http://localhost:5173" + pagePath, { waitUntil: "networkidle" });
    await page.locator("[data-menu-toggle]").click();
    await page.waitForTimeout(250);
    const info = await page.evaluate(() => {
      const menu = document.querySelector("[data-mobile-menu]");
      const r = menu.getBoundingClientRect();
      const items = [...menu.querySelectorAll("a,button")].map(el => {
        const b = el.getBoundingClientRect();
        return `${el.textContent.trim().slice(0,22)} @y${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`;
      });
      const cs = getComputedStyle(menu);
      return { y: Math.round(r.y), h: Math.round(r.height), w: Math.round(r.width), bg: cs.backgroundColor, color: cs.color, scrollW: document.documentElement.scrollWidth, items };
    });
    out.push({ page: pagePath, tone, w, ...info });
    await page.screenshot({ path: `qa/part3-menu-${tone}-${w}.jpg`, type: "jpeg", quality: 78 });
    await page.close();
  }
}
console.log(JSON.stringify(out, null, 1));
await browser.close();

import { chromium } from "playwright";
const browser = await chromium.launch({ args: ["--no-sandbox","--disable-dev-shm-usage","--disable-gpu"] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.goto("https://flowpoint-ai-34xv5f.freebuff.site/", { waitUntil: "networkidle" });
const toggle = page.locator("[data-menu-toggle]");
await toggle.click();
await page.waitForTimeout(400);
const info = await page.evaluate(() => {
  const menu = document.querySelector("[data-mobile-menu]");
  if (!menu) return { error: "no menu" };
  const cs = getComputedStyle(menu);
  const r = menu.getBoundingClientRect();
  const items = [...menu.querySelectorAll("a,button")].map(el => {
    const b = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return { text: el.textContent.trim().slice(0,30), href: el.getAttribute("href"), x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), display: s.display, visibility: s.visibility, opacity: s.opacity, color: s.color, fontSize: s.fontSize };
  });
  return { hidden: menu.hidden, display: cs.display, z: cs.zIndex, bg: cs.backgroundColor, rect: {x:r.x,y:r.y,w:r.width,h:r.height}, items };
});
console.log(JSON.stringify(info, null, 1));
await page.screenshot({ path: "qa/part3-menu-live-390.jpg", type: "jpeg", quality: 78 });
await browser.close();

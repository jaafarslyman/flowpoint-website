// Part 3 verify: retake only the changed sections. JPEG q78 into qa/part3/.
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const root = process.cwd();
const out = path.join(root, "qa/part3");
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const base = "http://localhost:5173";
const shot = async (page, name) => page.screenshot({ path: path.join(out, name + ".jpg"), type: "jpeg", quality: 78 });

const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu", "--disable-crash-reporter"] });

// Mobile menu open, both tones and widths.
for (const [w, tone, pagePath] of [[390, "light", "/"], [360, "light", "/"], [390, "dark", "/workload-check/"]]) {
  const page = await browser.newPage({ viewport: { width: w, height: 844 } });
  await page.goto(base + pagePath, { waitUntil: "networkidle" });
  await page.locator("[data-menu-toggle]").click();
  await page.waitForTimeout(250);
  await shot(page, `menu-open-${tone}-${w}`);
  await page.close();
}

// Mobile + desktop hero.
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(base + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  await shot(page, "hero-mobile-390");
  const noScroll = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  console.log("mobile no horizontal scroll:", noScroll);
  await page.close();
}
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(base + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  await shot(page, "hero-desktop-1440");
  const heroH = await page.evaluate(() => Math.round(document.querySelector(".hero").getBoundingClientRect().height));
  console.log("desktop hero height:", heroH);
  await page.close();
}

// How it works: all five steps (desktop pinned scroll) + mobile stack.
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(base + "/", { waitUntil: "networkidle" });
  const box = await page.evaluate(() => {
    const s = document.querySelector("[data-how-story]");
    return { top: Math.round(s.getBoundingClientRect().top + window.scrollY) };
  });
  await page.waitForTimeout(700);
  for (let i = 0; i < 5; i++) {
    await page.evaluate((dy) => window.scrollTo(0, dy), box.top + i * 900 + 200);
    // Wait for the pinned card to show this step, then shoot. Fixes the shots that
    // showed the previous step.
    await page
      .waitForFunction((n) => {
        const el = document.querySelector("[data-how-count]");
        return el && el.textContent.trim() === `Step ${n} of 5`;
      }, i + 1, { timeout: 8000 })
      .catch(() => {});
    await page.waitForTimeout(500);
    await shot(page, `how-step-${i + 1}`);
  }
  await page.close();
}
{
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(base + "/", { waitUntil: "networkidle" });
  await page.evaluate(() => document.querySelector("[data-how-story]").scrollIntoView());
  await page.waitForTimeout(500);
  await shot(page, "how-mobile-stack");
  await page.close();
}

// 3D at rest and pressed.
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.addInitScript(() => { document.addEventListener("DOMContentLoaded", () => { const h = document.querySelector("[data-stamp3d]"); if (h) h.dataset.pressed = "1"; }); });
  await page.goto(base + "/", { waitUntil: "networkidle" });
  await page.evaluate(() => document.querySelector(".signoff-visual").scrollIntoView({ block: "center" }));
  await page.waitForTimeout(2500);
  await shot(page, "stamp3d-rest");
  await page.locator("[data-stamp3d-btn]").click();
  await page.waitForTimeout(500);
  await shot(page, "stamp3d-pressed");
  await page.close();
}

// Video section: poster + three frames from the muxed cut.
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(base + "/", { waitUntil: "networkidle" });
  await page.evaluate(() => document.querySelector("#see-the-desk").scrollIntoView({ block: "center" }));
  await page.waitForTimeout(1200);
  await shot(page, "video-poster");
  for (const [i, frac] of [[1, 0.25], [2, 0.55], [3, 0.9]]) {
    // Seek inside the video and wait for the seeked event, so the shot is a real frame
    // and not the poster.
    // Load first, then seek: calling load() after a seek aborts it and leaves the poster.
    await page.evaluate(async (f) => {
      const v = document.querySelector("[data-demo-video]");
      v.querySelectorAll("source").forEach((s) => {
        if (s.dataset.src && !s.hasAttribute("data-mobile")) s.src = s.dataset.src;
      });
      v.load();
      await new Promise((res) => {
        v.addEventListener("loadedmetadata", res, { once: true });
        window.setTimeout(res, 5000);
      });
      if (!Number.isFinite(v.duration)) return;
      await new Promise((res) => {
        v.addEventListener("seeked", res, { once: true });
        v.currentTime = v.duration * f;
        window.setTimeout(res, 5000);
      });
    }, frac);
    await page.waitForTimeout(700);
    await shot(page, `video-frame-${i}`);
  }
  await page.close();
}

// Product page sections.
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(base + "/product/", { waitUntil: "networkidle" });
  for (const id of ["what-comes-in", "what-it-does", "what-it-remembers", "what-it-logs"]) {
    await page.evaluate((sid) => document.getElementById(sid).scrollIntoView({ block: "start" }), id);
    await page.waitForTimeout(600);
    await shot(page, `product-${id}`);
  }
  await page.close();
}

// Booking widget on /book.
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const slots = [];
  for (const dayOffset of [1, 2, 4]) {
    for (const hour of [10, 11, 14, 15]) {
      const d = new Date();
      d.setUTCDate(d.getUTCDate() + dayOffset);
      d.setUTCHours(hour, 0, 0, 0);
      slots.push(d.toISOString());
    }
  }
  await page.route("**/api/availability**", (route) => route.fulfill({ contentType: "application/json", body: JSON.stringify({ slots }) }));
  await page.goto(base + "/book/", { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
  const firstSlot = page.locator("[data-slot-area] .slot-btn").first();
  if (await firstSlot.count()) {
    await firstSlot.click();
    await page.waitForTimeout(400);
  }
  await shot(page, "booking-widget");
  const tz = await page.evaluate(() => document.querySelector("[data-tz-label]")?.textContent ?? "");
  console.log("tz label:", tz);
  await page.close();
}

await browser.close();
console.log("done:", fs.readdirSync(out).length, "shots");

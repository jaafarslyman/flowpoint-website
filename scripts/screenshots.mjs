// Full screenshot set (JPEG quality 80) against the deployed site.
// Run: SHOTS_BASE=https://... node scripts/screenshots.mjs
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright";

const BASE = process.env.SHOTS_BASE ?? "https://flowpoint-ai-34xv5f.freebuff.site";
const root = process.cwd();
const OUT = path.join(root, "docs/screenshots/shots");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const FFMPEG = "/opt/freebuff/ffmpeg/bin/ffmpeg";

const LAUNCH = {
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-crash-reporter", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
};
const DESKTOP = { width: 1440, height: 900 };
const MOBILE = { width: 390, height: 844 };
const SLICE = 1400;
const hideSel = async (page, sel) => page.evaluate((s) => { document.querySelectorAll(s).forEach((el) => el.style.setProperty("display", "none", "important")); }, sel);

const PAGES = [
  { path: "/", slug: "home", group: "01-home" },
  { path: "/product/", slug: "product", group: "02-product-trust-packages" },
  { path: "/packages/", slug: "packages", group: "02-product-trust-packages" },
  { path: "/trust/", slug: "trust", group: "02-product-trust-packages" },
  { path: "/about/", slug: "about", group: "03-company" },
  { path: "/contact/", slug: "contact", group: "03-company" },
  { path: "/faq/", slug: "faq", group: "03-company" },
  { path: "/privacy/", slug: "privacy", group: "04-legal-misc" },
  { path: "/terms/", slug: "terms", group: "04-legal-misc" },
  { path: "/unsubscribe/", slug: "unsubscribe", group: "04-legal-misc" },
  { path: "/404/", slug: "not-found", group: "04-legal-misc" },
  { path: "/book/confirmed/", slug: "book-confirmed", group: "04-legal-misc" },
  { path: "/book/manage/", slug: "book-manage", group: "04-legal-misc" },
  { path: "/workload-check/", slug: "workload-check", group: "05-booking-workload" },
  { path: "/book/", slug: "book", group: "05-booking-workload" },
];

const browser = await chromium.launch(LAUNCH);
let count = 0;
const log = (...a) => console.log(...a);

function dirFor(group) {
  const d = path.join(OUT, group);
  fs.mkdirSync(d, { recursive: true });
  return d;
}
async function shot(page, group, name, opts = {}) {
  const file = path.join(dirFor(group), `${name}.jpg`);
  await page.screenshot({ path: file, type: "jpeg", quality: 80, ...opts });
  count++;
}

async function autoScroll(page, passes = 1) {
  for (let pass = 0; pass < passes; pass++) {
    await page.evaluate(async () => {
      const step = Math.max(320, Math.round(window.innerHeight * 0.8));
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      let y = 0;
      for (let i = 0; i < 80; i++) {
        window.scrollTo(0, y);
        await sleep(110);
        const h = document.documentElement.scrollHeight;
        if (y + window.innerHeight >= h - 2) break;
        y += step;
      }
      window.scrollTo(0, 0);
      await sleep(350);
    });
  }
}

/* ---------------- 1. Every page, both viewports, full + top + sections ---------------- */
async function capturePage(p) {
  for (const vp of [
    { name: "desktop", viewport: DESKTOP, mobile: false },
    { name: "mobile", viewport: MOBILE, mobile: true },
  ]) {
    const ctx = await browser.newContext({ viewport: vp.viewport, deviceScaleFactor: 1, isMobile: vp.mobile, hasTouch: vp.mobile });
    const page = await ctx.newPage();
    page.on("pageerror", () => undefined);
    await page.goto(BASE + p.path, { waitUntil: "networkidle" });
    await page.waitForTimeout(p.slug === "home" ? 1700 : 900);
    await shot(page, p.group, `${p.slug}-${vp.name}-top`);
    await hideSel(page, ".mobile-cta-bar");
    await autoScroll(page);
    await page.waitForTimeout(500);
    await shot(page, p.group, `${p.slug}-${vp.name}-full`, { fullPage: true });
    await ctx.close();

    // Section slices, max 1400 px tall, in a 1400 px tall viewport, without sticky header.
    const sctx = await browser.newContext({ viewport: { width: vp.viewport.width, height: SLICE }, deviceScaleFactor: 1, isMobile: vp.mobile, hasTouch: vp.mobile });
    const sp = await sctx.newPage();
    await sp.goto(BASE + p.path, { waitUntil: "networkidle" });
    await hideSel(sp, ".site-header,.progress-bar,.mobile-cta-bar,.palette-backdrop");
    await sp.waitForTimeout(p.slug === "home" ? 1500 : 700);
    await autoScroll(sp);
    await sp.waitForTimeout(500);
    const sections = await sp.evaluate(() => {
      return Array.from(document.querySelectorAll("main > *"))
        .map((el, i) => {
          const r = el.getBoundingClientRect();
          const cls = typeof el.className === "string" ? el.className.split(/\s+/)[0] : "";
          return { i, top: Math.round(r.top + window.scrollY), h: Math.round(r.height), cls: cls || el.tagName.toLowerCase() };
        })
        .filter((s) => s.h > 40);
    });
    let n = 0;
    for (const s of sections) {
      for (let off = 0; off < s.h; off += SLICE) {
        n++;
        const chunkH = Math.min(SLICE, s.h - off);
        if (chunkH < 40) continue;
        await sp.evaluate((y) => window.scrollTo(0, y), s.top + off);
        await sp.waitForTimeout(320);
        await shot(sp, p.group, `${p.slug}-${vp.name}-section-${String(n).padStart(2, "0")}-${s.cls}`, {
          clip: { x: 0, y: 0, width: vp.viewport.width, height: chunkH },
        });
      }
    }
    await sctx.close();
    log("page", p.slug, vp.name, "sections", n);
  }
}

/* ---------------- 2. Menu and search open ---------------- */
async function captureMenuSearch() {
  const group = "06-states-media";
  // Desktop search open, then with a query.
  {
    const ctx = await browser.newContext({ viewport: DESKTOP, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    await page.waitForTimeout(1500);
    await page.locator(".palette-trigger").click();
    await page.waitForTimeout(450);
    await shot(page, group, "search-open-desktop");
    await page.fill("#palette-input", "pack");
    await page.waitForTimeout(300);
    await shot(page, group, "search-open-desktop-query");
    await ctx.close();
  }
  // Mobile menu open, then search open from the menu.
  {
    const ctx = await browser.newContext({ viewport: MOBILE, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    await page.waitForTimeout(1400);
    await page.locator("[data-menu-toggle]").click();
    await page.waitForTimeout(500);
    await shot(page, group, "menu-open-mobile");
    await page.locator(".mobile-search").click();
    await page.waitForTimeout(500);
    await shot(page, group, "search-open-mobile");
    await ctx.close();
  }
}

/* ---------------- 4. Video: poster (reduced motion) and 3 frames ---------------- */
async function captureVideo() {
  const group = "06-states-media";
  for (const vp of [
    { name: "desktop", viewport: DESKTOP, mobile: false },
    { name: "mobile", viewport: MOBILE, mobile: true },
  ]) {
    const ctx = await browser.newContext({ viewport: vp.viewport, deviceScaleFactor: 1, isMobile: vp.mobile, hasTouch: vp.mobile, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    await page.locator("#see-the-desk").scrollIntoViewIfNeeded();
    await page.waitForTimeout(1000);
    await hideSel(page, ".site-header,.mobile-cta-bar");
    await page.locator("#see-the-desk").scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await page.locator("#see-the-desk").screenshot({ path: path.join(dirFor(group), `video-poster-${vp.name}.jpg`), type: "jpeg", quality: 80 });
    count++;
    await ctx.close();
  }
  // Three frames from the encoded MP4, converted to JPEG q80 through Chromium.
  const tmp = path.join(root, ".tmp-media/frames");
  fs.mkdirSync(tmp, { recursive: true });
  const frames = [
    { t: "2.7", name: "video-frame-01-request-arrives" },
    { t: "8.7", name: "video-frame-02-draft-with-citations" },
    { t: "13.6", name: "video-frame-03-approved-and-logged" },
  ];
  const fctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const fp = await fctx.newPage();
  for (const f of frames) {
    const png = path.join(tmp, `${f.name}.png`);
    execFileSync(FFMPEG, ["-y", "-hide_banner", "-loglevel", "error", "-ss", f.t, "-i", path.join(root, "public/media/video/desk-walkthrough.mp4"), "-frames:v", "1", png]);
    const b64 = fs.readFileSync(png).toString("base64");
    await fp.setContent(`<html><body style="margin:0;background:#0a0b0d"><img src="data:image/png;base64,${b64}" style="display:block;width:1280px;height:720px"></body></html>`, { waitUntil: "load" });
    await shot(fp, group, f.name);
  }
  await fctx.close();
}

/* ---------------- 6. 3D piece at rest and pressed ---------------- */
async function capture3DRestPressed() {
  const group = "06-states-media";
  for (const item of [
    { slug: "trust", path: "/trust/", section: ".trust-stamp-section", host: ".trust-stamp-section .stamp3d", name: "3d-trust" },
    { slug: "home", path: "/", section: "section[aria-labelledby='signoff-title']", host: ".signoff-visual .stamp3d", name: "3d-home" },
  ]) {
    const ctx = await browser.newContext({ viewport: DESKTOP, deviceScaleFactor: 1 });
    await ctx.addInitScript(() => {
      // Mark as already pressed so the automatic scroll press does not fire: renders the rest state.
      document.addEventListener("DOMContentLoaded", () => {
        const h = document.querySelector("[data-stamp3d]");
        if (h) h.dataset.pressed = "1";
      });
    });
    const page = await ctx.newPage();
    await page.goto(BASE + item.path, { waitUntil: "networkidle" });
    await page.locator(item.host).scrollIntoViewIfNeeded();
    await page.waitForFunction((sel) => document.querySelector(sel)?.classList.contains("is-live"), item.host, { timeout: 20000 });
    await page.waitForTimeout(1300);
    await hideSel(page, ".site-header,.mobile-cta-bar");
    await page.locator(item.host).scrollIntoViewIfNeeded();
    await page.waitForTimeout(600);
    const sec = page.locator(item.section);
    await sec.screenshot({ path: path.join(dirFor(group), `${item.name}-rest.jpg`), type: "jpeg", quality: 80 });
    count++;
    // Tap the canvas to press the stamp.
    const box = await page.locator(item.host).boundingBox();
    await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.35);
    await page.waitForTimeout(2300);
    await sec.screenshot({ path: path.join(dirFor(group), `${item.name}-pressed.jpg`), type: "jpeg", quality: 80 });
    count++;
    await ctx.close();
    log("3d", item.name, "done");
  }
}

/* ---------------- Run ---------------- */
for (const p of PAGES) {
  await capturePage(p);
}

await captureVideo();
await capture3DRestPressed();
await browser.close();
log("TOTAL screenshots", count);

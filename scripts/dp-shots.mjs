// Part 4 verify: picker-only JPEG (q78) screenshots into qa/datepicker/shots/.
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import sharp from "sharp";

const base = process.env.BASE || "http://127.0.0.1:5173";
const out = path.join(process.cwd(), "qa/datepicker/shots");
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const PLAN = {
  "2026-12-29": 7, "2026-12-31": 4, "2027-01-04": 8, "2027-01-08": 6,
  "2027-01-12": 8, "2027-01-15": 2, "2027-01-19": 5, "2027-02-02": 3,
};
function slotsFor(from, to, plan = PLAN) {
  const times = ["10:00", "10:45", "11:30", "12:15", "13:00", "13:45", "14:30", "15:15"];
  const list = [];
  for (const [day, n] of Object.entries(plan)) {
    if (day < from || day > to) continue;
    for (const t of times.slice(0, n)) list.push(new Date(`${day}T${t}:00-05:00`).toISOString());
  }
  return list;
}

const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });

async function openPage(viewport, opts = {}) {
  const mobile = viewport.width < 720;
  const ctx = await browser.newContext({ viewport, timezoneId: "America/New_York", locale: "en-US", hasTouch: mobile, isMobile: mobile, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.route("**/api/availability**", async (route) => {
    const u = new URL(route.request().url());
    if (opts.delay) await new Promise((r) => setTimeout(r, opts.delay));
    const plan = opts.plan ?? PLAN;
    const slots = opts.empty ? [] : slotsFor(u.searchParams.get("from"), u.searchParams.get("to"), plan);
    await route.fulfill({ contentType: "application/json", body: JSON.stringify({ slots, timezone: "America/New_York" }) });
  });
  await page.goto(base + "/book/", { waitUntil: opts.delay ? "domcontentloaded" : "networkidle" });
  if (!opts.delay) await page.waitForTimeout(500);
  return { ctx, page };
}

const jpeg = { type: "jpeg", quality: 78 };
async function shotViewport(page, name) {
  const p = path.join(out, name + ".jpg");
  await page.screenshot({ path: p, ...jpeg });
  return p;
}
/** Screenshot the union of the given selectors, viewport pixels, clamped to the viewport. */
async function shotUnion(page, selectors, name, pad = 10) {
  const box = await page.evaluate((sels) => {
    let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
    for (const s of sels) {
      for (const el of document.querySelectorAll(s)) {
        const q = el.getBoundingClientRect();
        if (q.width === 0 || q.height === 0) continue;
        l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom);
      }
    }
    return { l, t, r, b };
  }, selectors);
  const vw = page.viewportSize().width;
  const vh = page.viewportSize().height;
  const x = Math.max(0, Math.floor(box.l - pad));
  const y = Math.max(0, Math.floor(box.t - pad));
  const width = Math.min(vw, Math.ceil(box.r + pad)) - x;
  const height = Math.min(vh, Math.ceil(box.b + pad)) - y;
  // Screenshot the viewport, then crop the union region with sharp (deviceScaleFactor 2).
  const buf = await page.screenshot({ type: "png" });
  const p = path.join(out, name + ".jpg");
  await sharp(buf)
    .extract({ left: x * 2, top: y * 2, width: width * 2, height: height * 2 })
    .jpeg({ quality: 78 })
    .toFile(p);
  return p;
}
async function shotEl(locator, name) {
  const p = path.join(out, name + ".jpg");
  await locator.screenshot({ path: p, ...jpeg });
  return p;
}
const scrollToPicker = (page) => page.evaluate(() => {
  const el = document.querySelector("[data-booking-calendar]");
  window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 130);
});

const made = [];

/* ---------- Desktop ---------- */
{
  const { ctx, page } = await openPage({ width: 1440, height: 1000 });
  await scrollToPicker(page);
  await page.waitForTimeout(300);
  made.push(await shotEl(page.locator("[data-booking-calendar]"), "desktop-01-closed"));

  const input = page.locator(".fpdp-input");
  await input.click();
  await page.waitForTimeout(350);
  made.push(await shotUnion(page, [".fpdp-field", ".fpdp-pop"], "desktop-02-open-presets"));

  await page.locator('.fpdp-day[data-key="2026-12-29"]').hover();
  await page.waitForTimeout(250);
  made.push(await shotUnion(page, [".fpdp-field", ".fpdp-pop"], "desktop-03-hover-tooltip"));

  // Keyboard focus ring: close, move the pointer away, reopen with the keyboard, ArrowRight to Dec 29.
  await page.keyboard.press("Escape");
  await page.mouse.move(4, 4);
  await input.focus();
  await page.keyboard.press("ArrowDown");
  await page.waitForTimeout(250);
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(200);
  made.push(await shotUnion(page, [".fpdp-field", ".fpdp-pop"], "desktop-04-keyboard-focus"));

  // Typed-invalid message.
  await page.keyboard.press("Escape");
  await input.fill("Dec 27 2026");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(300);
  made.push(await shotEl(page.locator("[data-booking-calendar]"), "desktop-05-typed-invalid"));

  // Preset applied with slots shown.
  await input.fill("");
  await input.click();
  await page.waitForTimeout(300);
  await page.locator('.fpdp-pop .fpdp-preset[data-preset="next-available"]').click();
  await page.waitForTimeout(400);
  made.push(await shotEl(page.locator("[data-booking-calendar]"), "desktop-06-preset-slots"));
  await ctx.close();
}
{
  // No openings in the visible months (Nov + Dec), with a later open day in January.
  const { ctx, page } = await openPage({ width: 1440, height: 1000 }, { plan: { "2027-01-04": 8, "2027-01-12": 8, "2027-01-15": 2 } });
  await scrollToPicker(page);
  await page.locator(".fpdp-input").click();
  await page.waitForTimeout(350);
  await page.locator(".fpdp-pop [aria-label='Previous month']").click();
  await page.waitForTimeout(350);
  made.push(await shotUnion(page, [".fpdp-field", ".fpdp-pop"], "desktop-07-no-openings"));
  await ctx.close();
}
{
  // Loading skeleton (delayed availability).
  const { ctx, page } = await openPage({ width: 1440, height: 1000 }, { delay: 8000 });
  await scrollToPicker(page);
  await page.waitForTimeout(200);
  await page.locator(".fpdp-input").click();
  await page.waitForTimeout(400);
  made.push(await shotUnion(page, [".fpdp-field", ".fpdp-pop"], "desktop-08-loading-skeleton"));
  await ctx.close();
}

/* ---------- Mobile 390 ---------- */
{
  const { ctx, page } = await openPage({ width: 390, height: 844 });
  await scrollToPicker(page);
  await page.waitForTimeout(300);
  made.push(await shotEl(page.locator("[data-booking-calendar]"), "mobile-01-trigger"));

  await page.locator(".fpdp-input").click();
  await page.waitForTimeout(450);
  made.push(await shotViewport(page, "mobile-02-sheet-top"));

  // Scroll to and tap Dec 29; the sheet stays open.
  await page.locator('.fpdp-sheet .fpdp-day[data-key="2026-12-29"]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(250);
  await page.locator('.fpdp-sheet .fpdp-day[data-key="2026-12-29"]').click();
  await page.waitForTimeout(300);
  made.push(await shotViewport(page, "mobile-03-sheet-selected"));

  // Move to January and pick Jan 4: confirm button is active.
  await page.locator('.fpdp-sheet .fpdp-day[data-key="2027-01-04"]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(250);
  await page.locator('.fpdp-sheet .fpdp-day[data-key="2027-01-04"]').click();
  await page.waitForTimeout(300);
  made.push(await shotViewport(page, "mobile-04-confirm-active"));

  // Confirm: sheet closes, trigger shows the date, slots appear.
  await page.locator(".fpdp-confirm").click();
  await page.waitForTimeout(450);
  await scrollToPicker(page);
  await page.waitForTimeout(200);
  made.push(await shotEl(page.locator("[data-booking-calendar]"), "mobile-05-after-confirm-slots"));
  await ctx.close();
}

await browser.close();
for (const f of made) console.log(path.basename(f), (fs.statSync(f).size / 1024).toFixed(0) + "KB");
console.log("files:", made.length);

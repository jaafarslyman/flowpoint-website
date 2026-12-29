// Run axe-core on the date picker in each state (desktop closed/open/invalid/no-openings/loading,
// mobile sheet open). Prints every violation with its target.
import fs from "node:fs";
import { chromium } from "playwright";

const base = process.env.BASE || "http://127.0.0.1:5173";
const axeSource = fs.readFileSync("node_modules/axe-core/axe.min.js", "utf8");

const PLAN = {
  "2026-12-29": 7, "2026-12-31": 4, "2027-01-04": 8, "2027-01-08": 6,
  "2027-01-12": 8, "2027-01-15": 2, "2027-01-19": 5, "2027-02-02": 3,
};
function slotsFor(from, to, plan = PLAN) {
  const times = ["10:00", "10:45", "11:30", "12:15", "13:00", "13:45", "14:30", "15:15"];
  const out = [];
  for (const [day, n] of Object.entries(plan)) {
    if (day < from || day > to) continue;
    for (const t of times.slice(0, n)) out.push(new Date(`${day}T${t}:00-05:00`).toISOString());
  }
  return out;
}

const results = [];
async function audit(page, label, selector) {
  await page.addScriptTag({ content: axeSource });
  const res = await page.evaluate(async (sel) => {
    const el = document.querySelector(sel);
    if (!el) return { error: `missing ${sel}` };
    const r = await window.axe.run(el, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] },
    });
    return {
      passes: r.passes.length,
      incomplete: r.incomplete.map((i) => ({ id: i.id, nodes: i.nodes.length })),
      violations: r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.map((n) => n.target.join(" ")) })),
    };
  }, selector);
  results.push({ state: label, scope: selector, ...res });
  const v = res.error ? [res.error] : res.violations.map((x) => `${x.id} [${x.impact}] ${x.nodes.join(", ")}`);
  console.log(`${res.error || res.violations.length === 0 ? "PASS" : "FAIL"} ${label}${res.error ? " — " + res.error : ` — ${res.passes} checks pass, ${res.violations.length} violations, ${res.incomplete.length} incomplete`}`);
  for (const line of v) console.log("   ", line);
}

const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });

async function makePage(viewport, opts = {}) {
  const mobile = viewport.width < 720;
  const ctx = await browser.newContext({ viewport, timezoneId: "America/New_York", locale: "en-US", hasTouch: mobile, isMobile: mobile });
  const page = await ctx.newPage();
  await page.route("**/api/availability**", async (route) => {
    const u = new URL(route.request().url());
    if (opts.delay) await new Promise((r) => setTimeout(r, opts.delay));
    const slots = opts.empty ? [] : slotsFor(u.searchParams.get("from"), u.searchParams.get("to"), opts.plan);
    await route.fulfill({ contentType: "application/json", body: JSON.stringify({ slots, timezone: "America/New_York" }) });
  });
  await page.goto(base + "/book/", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(500);
  return { ctx, page };
}

// Desktop states.
{
  const { ctx, page } = await makePage({ width: 1440, height: 1000 });
  await audit(page, "desktop closed", "[data-booking-calendar]");
  await page.locator(".fpdp-input").click();
  await page.waitForTimeout(300);
  await audit(page, "desktop open", "[data-booking-calendar]");
  await page.keyboard.press("ArrowDown");
  await page.waitForTimeout(100);
  await audit(page, "desktop open, focus on day", "[data-booking-calendar]");
  await page.keyboard.press("Escape");
  await page.locator(".fpdp-input").fill("Dec 27 2026");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(200);
  await audit(page, "desktop typed-invalid", "[data-booking-calendar]");
  await page.locator(".fpdp-input").fill("tomorrow");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(250);
  await page.locator(".slot-btn").first().click();
  await page.waitForTimeout(150);
  await audit(page, "desktop date chosen with slots", "[data-booking-calendar]");
  await ctx.close();
}
{
  const { ctx, page } = await makePage({ width: 1440, height: 1000 }, { plan: { "2027-01-04": 8, "2027-01-12": 8, "2027-01-15": 2 } });
  await page.locator(".fpdp-input").click();
  await page.waitForTimeout(300);
  await page.locator(".fpdp-pop [aria-label='Previous month']").click();
  await page.waitForTimeout(300);
  await audit(page, "desktop no-openings with next available", "[data-booking-calendar]");
  await ctx.close();
}
{
  const { ctx, page } = await makePage({ width: 1440, height: 1000 }, { delay: 4000 });
  await page.locator(".fpdp-input").click();
  await page.waitForTimeout(300);
  await audit(page, "desktop loading skeleton", "[data-booking-calendar]");
  await ctx.close();
}
// Mobile sheet.
{
  const { ctx, page } = await makePage({ width: 390, height: 844 });
  await audit(page, "mobile closed", "[data-booking-calendar]");
  await page.locator(".fpdp-input").click();
  await page.waitForTimeout(400);
  await audit(page, "mobile sheet open", ".fpdp-sheet");
  await page.locator('.fpdp-sheet .fpdp-day[data-key="2026-12-29"]').click();
  await page.waitForTimeout(200);
  await audit(page, "mobile sheet with selected day", ".fpdp-sheet");
  await ctx.close();
}

await browser.close();
const failed = results.filter((r) => r.error || (r.violations && r.violations.length > 0));
fs.mkdirSync("qa/datepicker", { recursive: true });
fs.writeFileSync("qa/datepicker/axe.json", JSON.stringify(results, null, 2));
console.log(failed.length === 0 ? "\nAXE: no violations" : `\nAXE: ${failed.length} state(s) with violations`);
process.exit(failed.length ? 1 : 0);

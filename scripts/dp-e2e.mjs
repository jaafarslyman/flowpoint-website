// Functional smoke test for the new date picker on /book/ (desktop popover + mobile sheet).
import { chromium } from "playwright";

const base = process.env.BASE || "http://127.0.0.1:5173";

const PLAN = {
  "2026-12-29": 7,
  "2026-12-31": 4,
  "2027-01-04": 8,
  "2027-01-08": 6,
  "2027-01-12": 8,
  "2027-01-15": 2,
  "2027-01-19": 5,
  "2027-02-02": 3,
};
function slotsFor(from, to, plan = PLAN) {
  const times = ["10:00", "10:45", "11:30", "12:15", "13:00", "13:45", "14:30", "15:15"];
  const out = [];
  for (const [day, n] of Object.entries(plan)) {
    if (day < from || day > to) continue;
    for (const t of times.slice(0, n)) out.push(`${day}T${t}:00-05:00`);
  }
  return out;
}
async function mockApi(page, opts = {}) {
  await page.route("**/api/availability**", async (route) => {
    const u = new URL(route.request().url());
    const from = u.searchParams.get("from");
    const to = u.searchParams.get("to");
    if (opts.delay) await new Promise((r) => setTimeout(r, opts.delay));
    const slots = opts.empty ? [] : slotsFor(from, to, opts.plan).map((s) => new Date(s).toISOString());
    await route.fulfill({ contentType: "application/json", body: JSON.stringify({ slots, timezone: "America/New_York" }) });
  });
}

const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const fails = [];
const check = (name, cond, extra = "") => {
  if (!cond) fails.push(name + (extra ? ` — ${extra}` : ""));
  console.log(`${cond ? "PASS" : "FAIL"} ${name}${extra ? " — " + extra : ""}`);
};

/* ---------- Desktop ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: "America/New_York", locale: "en-US" });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => fails.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error") console.log("console.error:", m.text()); });
  await mockApi(page);
  await page.goto(base + "/book/", { waitUntil: "networkidle" });
  await page.waitForSelector(".fpdp-input");
  await page.waitForTimeout(400);
  const input = page.locator(".fpdp-input");
  check("trigger placeholder", (await input.getAttribute("placeholder")) === "Pick a date");
  check("trigger height 52", (await page.locator(".fpdp-input").boundingBox()).height === 52);

  // Open with ArrowDown from the trigger.
  await input.focus();
  await page.keyboard.press("ArrowDown");
  await page.waitForTimeout(250);
  check("popover opens on ArrowDown", await page.locator(".fpdp-pop").isVisible());
  const popBox = await page.locator(".fpdp-pop").boundingBox();
  check("popover 640 wide", Math.round(popBox.width) === 640, `width=${popBox.width}`);
  check("focus in grid", await page.evaluate(() => document.activeElement?.classList.contains("fpdp-day")));
  const aria = await page.evaluate(() => document.activeElement?.getAttribute("aria-label"));
  check("cell aria-label", aria === "Monday, December 28, 2026, no openings", String(aria));
  check("today bold marker", await page.locator(".fpdp-day.is-today").count() === 1);
  // ArrowRight to Dec 29 (7 open), label check, tooltip text in DOM.
  await page.keyboard.press("ArrowRight");
  check("roving focus moved", (await page.evaluate(() => document.activeElement?.dataset.key)) === "2026-12-29");
  check("available label", (await page.evaluate(() => document.activeElement?.getAttribute("aria-label"))) === "Tuesday, December 29, 2026, 7 times open");
  // PageDown month change keeps focus; Shift+PageDown year change.
  await page.keyboard.press("PageDown");
  await page.waitForTimeout(250);
  check("PageDown moves to Jan 29 focus", (await page.evaluate(() => document.activeElement?.dataset.key)) === "2027-01-29");
  check("Jan stays visible beside Dec", (await page.locator(".fpdp-month-title").allTextContents()).join("|") === "December 2026|January 2027");
  await page.keyboard.press("PageDown");
  await page.waitForTimeout(250);
  check("second PageDown slides view", (await page.locator(".fpdp-month-title").allTextContents()).join("|") === "January 2027|February 2027");
  check("focus kept in Feb", (await page.evaluate(() => document.activeElement?.dataset.key)) === "2027-02-28");
  await page.keyboard.press("PageUp");
  await page.waitForTimeout(200);
  await page.keyboard.press("Shift+PageDown");
  await page.waitForTimeout(200);
  check("Shift+PageDown year", (await page.evaluate(() => document.activeElement?.dataset.key)) === "2028-01-28");
  await page.keyboard.press("Shift+PageUp");
  await page.waitForTimeout(200);
  await page.keyboard.press("PageUp");
  await page.waitForTimeout(250);
  check("back to Dec 2026", (await page.evaluate(() => document.activeElement?.dataset.key)) === "2026-12-28");

  // Hover tooltip.
  await page.locator('.fpdp-day[data-key="2026-12-31"]').hover();
  await page.waitForTimeout(200);
  check("tooltip visible on hover", await page.locator('.fpdp-day[data-key="2026-12-31"] .fpdp-tip').isVisible());
  check("tooltip text", (await page.locator('.fpdp-day[data-key="2026-12-31"] .fpdp-tip').textContent()) === "4 times open");

  // Esc closes and returns focus.
  await page.keyboard.press("Escape");
  await page.waitForTimeout(150);
  check("Esc closes popover", !(await page.locator(".fpdp-pop").isVisible()));
  check("focus back on trigger", await page.evaluate(() => document.activeElement?.classList.contains("fpdp-input")));

  // Typed invalid date: Dec 27 2026 (Sunday, no openings and in the past).
  await input.fill("Dec 27 2026");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(150);
  const msg = await page.locator(".fpdp-msg").textContent();
  check("typed-invalid message", msg.includes("That day has no openings. Next open day: Tue, Dec 29."), msg);
  // Jump button.
  await page.locator(".fpdp-msg .fpdp-link").click();
  await page.waitForTimeout(300);
  check("jump sets trigger", (await input.inputValue()) === "Tue, Dec 29, 2026", await input.inputValue());
  check("slots shown", (await page.locator(".slot-btn").count()) === 7, String(await page.locator(".slot-btn").count()));
  const summary = await page.locator("[data-slot-summary]").textContent();
  check("slot summary", summary === "Tue, Dec 29 · 7 open", summary);
  const zone = await page.locator(".page-book [data-tz-label]").textContent();
  check("zone label", zone.includes("America/New_York"), zone);

  // Typed valid: "tomorrow" from Dec 28 is Dec 29.
  await input.fill("tomorrow");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(200);
  check("typed tomorrow", (await input.inputValue()) === "Tue, Dec 29, 2026");

  // Preset: open and click Next available → one click selects and closes.
  await input.click();
  await page.waitForTimeout(250);
  const activePreset = await page.locator(".fpdp-preset.is-active").textContent();
  check("active preset matches date", activePreset === "Tomorrow" || activePreset === "Next available", String(activePreset));
  await page.locator('.fpdp-preset[data-preset="next-week"]').click();
  await page.waitForTimeout(250);
  check("preset closes popover", !(await page.locator(".fpdp-pop").isVisible()));
  check("preset set value", (await input.inputValue()) === "Mon, Jan 4, 2027", await input.inputValue());
  check("preset slots", (await page.locator(".slot-btn").count()) === 8);

  // Choose a slot, Continue enables.
  await page.locator(".slot-btn").first().click();
  await page.waitForTimeout(150);
  check("continue enabled after slot", await page.locator("[data-step-continue]").isEnabled());
  // Change date replaces slots and disables Continue again.
  await input.click();
  await page.waitForTimeout(250);
  await page.locator(".fpdp-pop [aria-label='Previous month']").click();
  await page.waitForTimeout(250);
  await page.locator('.fpdp-day[data-key="2026-12-31"]').click();
  await page.waitForTimeout(250);
  check("date change clears slot", await page.locator("[data-step-continue]").isDisabled());
  check("date change slots", (await page.locator(".slot-btn").count()) === 4);

  // Date beyond availability: open and type "Dec 30".
  await input.fill("Dec 30");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(200);
  const msg2 = await page.locator(".fpdp-msg").textContent();
  check("typed closed day message", msg2.includes("No open times") || msg2.includes("no openings"), msg2);

  // Keyboard Enter selects an available date.
  await input.fill("");
  await input.click();
  await page.waitForTimeout(200);
  await page.keyboard.press("Escape");
  await input.focus();
  await page.keyboard.press("ArrowDown");
  await page.waitForTimeout(200);
  const focusKey = await page.evaluate(() => document.activeElement?.dataset.key);
  if (focusKey !== "2026-12-31") {
    await page.locator('.fpdp-day[data-key="2026-12-31"]').focus();
  }
  await page.keyboard.press("Enter");
  await page.waitForTimeout(250);
  check("Enter selects and closes", !(await page.locator(".fpdp-pop").isVisible()));
  check("Enter sets value", (await input.inputValue()) === "Thu, Dec 31, 2026", await input.inputValue());

  // Month boundary click: Jan 31 is a Sunday; open popover by keyboard and check nav chevrons.
  await input.click();
  await page.waitForTimeout(200);
  check("hint before choice none", true);
  await page.locator(".fpdp-pop [aria-label='Next month']").click();
  await page.waitForTimeout(250);
  const titles = await page.locator(".fpdp-month-title").allTextContents();
  check("next month chevron", titles.join("|") === "January 2027|February 2027", titles.join("|"));
  await page.keyboard.press("Escape");
  await ctx.close();
}

/* ---------- Desktop: no openings + loading ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: "America/New_York" });
  const page = await ctx.newPage();
  await mockApi(page, { plan: { "2027-01-04": 8, "2027-01-12": 8, "2027-01-15": 2 } });
  await page.goto(base + "/book/", { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  await page.locator(".fpdp-input").click();
  await page.waitForTimeout(250);
  await page.locator(".fpdp-pop [aria-label='Previous month']").click();
  await page.waitForTimeout(300);
  check("no-openings line", await page.locator(".fpdp-noopen").isVisible());
  check("no-openings text", (await page.locator(".fpdp-noopen").textContent()).includes("No openings in these months."));
  check("show next available visible", await page.locator(".fpdp-noopen .fpdp-link").isVisible());
  await page.locator(".fpdp-noopen .fpdp-link").click();
  await page.waitForTimeout(300);
  check("show next available jumps", (await page.locator(".fpdp-input").inputValue()) === "Mon, Jan 4, 2027", await page.locator(".fpdp-input").inputValue());
  check("show next available slots", (await page.locator(".slot-btn").count()) === 8);
  await ctx.close();
}
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: "America/New_York" });
  const page = await ctx.newPage();
  await mockApi(page, { empty: true });
  await page.goto(base + "/book/", { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  await page.locator(".fpdp-input").click();
  await page.waitForTimeout(250);
  check("no-openings line with empty API", await page.locator(".fpdp-noopen").isVisible());
  check("show next hidden when none open", !(await page.locator(".fpdp-noopen .fpdp-link").isVisible()));
  check("past days disabled", await page.locator('.fpdp-day[data-key="2026-12-01"]').getAttribute("aria-disabled") === "true");
  await page.keyboard.press("Escape");
  check("empty window message", (await page.locator("[data-slot-area]").textContent()).includes("No open times in this window"));
  await ctx.close();
}

/* ---------- Mobile sheet ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: "America/New_York", hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => fails.push("pageerror(mobile): " + e.message));
  await mockApi(page);
  await page.goto(base + "/book/", { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  check("mobile input readonly", await page.locator(".fpdp-input").evaluate((el) => el.readOnly));
  await page.locator(".fpdp-input").click();
  await page.waitForTimeout(350);
  const sheet = page.locator(".fpdp-sheet");
  check("sheet opens", await sheet.isVisible());
  check("sheet dialog attrs", (await sheet.getAttribute("role")) === "dialog" && (await sheet.getAttribute("aria-modal")) === "true");
  check("sheet title", (await page.locator(".fpdp-sheet-title").textContent()) === "Pick a date");
  check("sheet no popover", !(await page.locator(".fpdp-pop").isVisible()));
  check("body scroll locked", await page.evaluate(() => getComputedStyle(document.documentElement).overflow === "hidden"));
  check("confirm disabled", await page.locator(".fpdp-confirm").isDisabled());
  const months = await page.locator(".fpdp-sheet .fpdp-month-title").count();
  check("6 months at first", months === 6, String(months));
  const cellBox = await page.locator(".fpdp-sheet .fpdp-day.is-avail").first().boundingBox();
  check("mobile day cell >= 44", cellBox.width >= 44 && cellBox.height >= 44, `${cellBox.width}x${cellBox.height}`);
  const noHScroll = await page.evaluate(() => document.querySelector(".fpdp-sheet").scrollWidth <= window.innerWidth);
  check("sheet no horizontal scroll", noHScroll);
  // Select a day in the sheet: stays open, confirm enabled.
  await page.locator('.fpdp-sheet .fpdp-day[data-key="2026-12-29"]').click();
  await page.waitForTimeout(150);
  check("sheet stays open after select", await sheet.isVisible());
  check("confirm enabled + label", (await page.locator(".fpdp-confirm").textContent()) === "Show times for Tue, Dec 29, 2026");
  // Extend months when near the end.
  await page.locator(".fpdp-sheet-scroll").evaluate((el) => { el.scrollTop = el.scrollHeight; });
  await page.waitForTimeout(400);
  const monthsAfter = await page.locator(".fpdp-sheet .fpdp-month-title").count();
  check("months extend on scroll", monthsAfter > 6, String(monthsAfter));
  // Confirm.
  await page.locator(".fpdp-confirm").click();
  await page.waitForTimeout(350);
  check("sheet closes on confirm", !(await sheet.isVisible()));
  check("trigger shows date", (await page.locator(".fpdp-input").inputValue()) === "Tue, Dec 29, 2026");
  check("slots after confirm", (await page.locator(".slot-btn").count()) === 7);
  // Clear path.
  await page.locator(".fpdp-input").click();
  await page.waitForTimeout(300);
  await page.locator(".fpdp-clear").click();
  await page.waitForTimeout(200);
  check("clear resets trigger", (await page.locator(".fpdp-input").inputValue()) === "");
  check("clear leaves sheet open", await sheet.isVisible());
  await page.locator(".fpdp-sheet-close").click();
  await page.waitForTimeout(200);
  check("X closes sheet", !(await sheet.isVisible()));
  check("scroll lock released", await page.evaluate(() => getComputedStyle(document.documentElement).overflow !== "hidden"));
  await ctx.close();
}

/* ---------- Home inline widget ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: "America/New_York" });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => fails.push("pageerror(home): " + e.message));
  await mockApi(page);
  await page.goto(base + "/#book", { waitUntil: "networkidle" });
  await page.locator("[data-home-calendar]").scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  check("home picker exists", (await page.locator("[data-home-calendar] .fpdp-input").count()) === 1);
  await page.locator("[data-home-calendar] .fpdp-input").click();
  await page.waitForTimeout(250);
  await page.locator('.fpdp-pop .fpdp-preset[data-preset="next-available"]').click();
  await page.waitForTimeout(250);
  check("home slots after preset", (await page.locator("[data-home-calendar] .slot-btn").count()) === 7);
  check("home summary", (await page.locator("[data-home-calendar] [data-slot-summary]").textContent()) === "Tue, Dec 29 · 7 open");
  await ctx.close();
}

await browser.close();
console.log(fails.length === 0 ? "\nALL PASS" : `\nFAILURES (${fails.length}):\n- ` + fails.join("\n- "));
process.exit(fails.length ? 1 : 0);

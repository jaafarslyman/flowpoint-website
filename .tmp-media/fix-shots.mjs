import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const out = path.join(process.cwd(), "qa/fixes");
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const base = "http://127.0.0.1:5173";
const jpeg = { type: "jpeg", quality: 72 };

const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"] });
const shot = (page, name, opts = {}) => page.screenshot({ path: path.join(out, name + ".jpg"), ...jpeg, ...opts });

// 1 + 2: home cards. Step 1 inbox (Kestrel row), step 5 approved (stamp clear of text).
{
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto(base + "/", { waitUntil: "networkidle" });
  const top = await p.evaluate(() => Math.round(document.querySelector("[data-how-story]").getBoundingClientRect().top + window.scrollY));
  for (const [i, name] of [[0, "01-home-card-inbox"], [4, "02-home-card-approved"]]) {
    await p.evaluate((y) => window.scrollTo(0, y), top + i * 900 + 200);
    await p.waitForTimeout(1400);
    await shot(p, name);
  }
  await p.close();
}

// 3 + 4: product layout.
{
  const p = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await p.goto(base + "/product/", { waitUntil: "networkidle" });
  await p.evaluate(() => document.getElementById("what-comes-in").scrollIntoView({ block: "start" }));
  await p.waitForTimeout(700);
  await shot(p, "03-product-section");
  await p.evaluate(() => document.getElementById("what-it-does").scrollIntoView({ block: "start" }));
  await p.waitForTimeout(700);
  await shot(p, "04-product-verbs");
  await p.close();
}

// 5: video captions at 13 s (approve cue) with the track shown.
{
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto(base + "/", { waitUntil: "networkidle" });
  await p.evaluate(() => document.querySelector("#see-the-desk").scrollIntoView({ block: "center" }));
  await p.waitForTimeout(800);
  await p.evaluate(async () => {
    const v = document.querySelector("[data-demo-video]");
    v.querySelectorAll("source").forEach((s) => { if (s.dataset.src && !s.hasAttribute("data-mobile")) s.src = s.dataset.src; });
    v.load();
    await new Promise((r) => { v.addEventListener("loadedmetadata", r, { once: true }); setTimeout(r, 5000); });
    if (v.textTracks[0]) v.textTracks[0].mode = "showing";
    await new Promise((r) => { v.addEventListener("seeked", r, { once: true }); v.currentTime = 13.4; setTimeout(r, 5000); });
  });
  await p.waitForTimeout(900);
  const box = await p.locator("[data-demo-video]").boundingBox();
  await shot(p, "05-video-captions-13s", { clip: box });
  await p.close();
}

// 6: which source loads at 390 px. Overlay shows the real src of each source.
{
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await p.goto(base + "/", { waitUntil: "networkidle" });
  await p.evaluate(() => document.querySelector("#see-the-desk").scrollIntoView({ block: "center" }));
  await p.waitForTimeout(1500);
  const src = await p.evaluate(() => {
    const v = document.querySelector("[data-demo-video]");
    const picked = [...v.querySelectorAll("source")].filter((s) => s.getAttribute("src")).map((s) => s.getAttribute("src"));
    const box = document.createElement("pre");
    box.id = "src-proof";
    box.style.cssText = "position:fixed;left:8px;right:8px;bottom:8px;z-index:9999;margin:0;padding:10px;background:#0a0b0d;color:#f3efe7;font:12px/1.4 monospace;border:1px solid #ff4b1f;border-radius:6px;white-space:pre-wrap";
    box.textContent = "390 px screen: sources with a src\n" + (picked.join("\n") || "(none)");
    document.body.append(box);
    return picked;
  });
  console.log("mobile sources:", JSON.stringify(src));
  await p.evaluate(() => window.scrollTo(0, document.querySelector("#see-the-desk").getBoundingClientRect().top + window.scrollY - 20));
  await p.waitForTimeout(400);
  await shot(p, "06-video-source-390");
  await p.close();
}

// 7: mobile menu open.
{
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await p.goto(base + "/", { waitUntil: "networkidle" });
  await p.locator("[data-menu-toggle]").click();
  await p.waitForTimeout(300);
  await shot(p, "07-menu-open-390");
  await p.close();
}

// 8: booking with no-slot days ("No times").
{
  const p = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const slots = [];
  for (const d0 of [1, 2, 4]) for (const h of [10, 11, 14]) {
    const d = new Date(); d.setUTCDate(d.getUTCDate() + d0); d.setUTCHours(h, 0, 0, 0); slots.push(d.toISOString());
  }
  await p.route("**/api/availability**", (r) => r.fulfill({ contentType: "application/json", body: JSON.stringify({ slots }) }));
  await p.goto(base + "/book/", { waitUntil: "networkidle" });
  await p.waitForTimeout(1200);
  const counts = await p.evaluate(() => [...document.querySelectorAll(".day-chip .day-count")].map((e) => e.textContent));
  console.log("day counts:", JSON.stringify(counts));
  await shot(p, "08-booking-empty-days");
  await p.locator("[data-slot-area] .slot-btn").first().click();
  await p.waitForTimeout(400);
  await shot(p, "09-booking-slot-held");
  await p.close();
}

await browser.close();

// 10-12: the re-taken pack shots that were defects.
for (const [src, dst] of [
  ["qa/part3/video-frame-2.jpg", "10-pack-video-frame-2"],
  ["qa/part3/how-step-3.jpg", "11-pack-how-step-3"],
  ["qa/part3/how-step-4.jpg", "12-pack-how-step-4"],
  ["qa/part3/how-step-5.jpg", "13-pack-how-step-5"],
  ["qa/part3/booking-widget.jpg", "14-pack-booking-slot"],
]) {
  fs.copyFileSync(path.join(process.cwd(), src), path.join(out, dst + ".jpg"));
}
console.log("files:", fs.readdirSync(out).length);

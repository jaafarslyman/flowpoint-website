import { chromium } from "playwright";
const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"] });
const base = "http://127.0.0.1:5173";

// Product page layout and verb cards.
{
  const p = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await p.goto(base + "/product/", { waitUntil: "networkidle" });
  await p.evaluate(() => document.getElementById("what-comes-in").scrollIntoView({ block: "start" }));
  await p.waitForTimeout(600);
  await p.screenshot({ path: ".tmp-media/v-product.png" });
  await p.evaluate(() => document.getElementById("what-it-does").scrollIntoView({ block: "start" }));
  await p.waitForTimeout(600);
  await p.screenshot({ path: ".tmp-media/v-product-verbs.png" });
  await p.close();
}

// Mobile menu: count visible Close and Book a call.
{
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await p.goto(base + "/", { waitUntil: "networkidle" });
  await p.locator("[data-menu-toggle]").click();
  await p.waitForTimeout(300);
  const visible = await p.evaluate(() => {
    const seen = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== "hidden"; };
    const close = [...document.querySelectorAll("button, a")].filter((el) => /^close$/i.test(el.textContent.trim()) && seen(el)).length;
    const cta = [...document.querySelectorAll("a, button")].filter((el) => el.textContent.trim() === "Book a call" && seen(el)).length;
    return { close, cta };
  });
  console.log("menu visible close/cta:", JSON.stringify(visible));
  await p.screenshot({ path: ".tmp-media/v-menu.png" });
  await p.close();
}

// Booking with real slots and with an empty day.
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
  const bad = counts.filter((c) => c === "—").length;
  console.log("bare dash chips:", bad);
  await p.screenshot({ path: ".tmp-media/v-book.png" });
  await p.close();
}

// Video sources: mobile gets the 720 file only, desktop gets 1080/webm.
for (const [w, label] of [[390, "mobile"], [1440, "desktop"]]) {
  const p = await browser.newPage({ viewport: { width: w, height: 900 } });
  await p.goto(base + "/", { waitUntil: "networkidle" });
  await p.evaluate(() => document.querySelector("#see-the-desk").scrollIntoView({ block: "center" }));
  await p.waitForTimeout(1500);
  const srcs = await p.evaluate(() => [...document.querySelectorAll("[data-demo-video] source")].map((s) => s.getAttribute("src") || "none"));
  console.log(label, "sources:", JSON.stringify(srcs));
  await p.close();
}

await browser.close();

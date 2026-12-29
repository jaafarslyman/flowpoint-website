// Renders the pressed state of the Three.js stamp press once and saves it as the
// static WebP fallback / placeholder. Needs a running preview server and a
// software WebGL2 Chromium (SwiftShader).
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright";

const root = process.cwd();
const base = process.env.PREVIEW_URL ?? "http://127.0.0.1:3000";
const tmp = path.join(root, ".tmp-media/stamp-3d.png");
const out = path.join(root, "public/media/stamp-3d.webp");
fs.mkdirSync(path.dirname(tmp), { recursive: true });

const browser = await chromium.launch({
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-crash-reporter", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
await page.goto(`${base}/trust/`, { waitUntil: "networkidle" });
await page.locator(".stamp3d").scrollIntoViewIfNeeded();
await page.waitForFunction(() => document.querySelector(".stamp3d")?.classList.contains("is-live") && document.querySelector(".stamp3d canvas"), null, { timeout: 15000 });
await page.waitForTimeout(3200);
await page.evaluate(() => {
  const host = document.querySelector(".stamp3d");
  document.querySelectorAll("body, html, main, section, .trust-stamp-grid, .trust-stamp-grid > div").forEach((el) => {
    el.style.setProperty("background", "transparent", "important");
    el.style.setProperty("background-color", "transparent", "important");
  });
  host.style.setProperty("background", "transparent", "important");
  host.style.setProperty("border-color", "transparent", "important");
  host.style.setProperty("box-shadow", "none", "important");
  for (const sel of [".stamp3d-btn", ".stamp3d-fallback"]) host.querySelector(sel)?.style.setProperty("display", "none", "important");
  document.querySelectorAll(".site-header, .site-footer, header, footer").forEach((el) => el.style.setProperty("display", "none", "important"));
  document.querySelector(".mobile-cta-bar")?.style.setProperty("display", "none");
});
await page.waitForTimeout(400);
const el = page.locator(".stamp3d");
const box = await el.boundingBox();
console.log("host box", JSON.stringify(box));
await el.screenshot({ path: tmp, omitBackground: true });
await browser.close();
execFileSync("/opt/freebuff/ffmpeg/bin/ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", "-i", tmp, "-vf", "scale=1200:800:flags=lanczos", "-c:v", "libwebp", "-quality", "86", out]);
console.log("wrote", out, (fs.statSync(out).size / 1024).toFixed(0) + "KB");

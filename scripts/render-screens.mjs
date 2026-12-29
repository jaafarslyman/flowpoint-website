// Renders the FlowPoint desk screens at 3x into public/media/screens/ (Part 3).
// Laptop exports >= 2400px wide, phone >= 1600px, as AVIF + WebP. Device frames sit on a
// studio backdrop and are drawn as real SVG chrome (see framedMarkup).
// Also composites the home hero (laptop + phone) into one image set.
// Run: node scripts/render-screens.mjs [kind1,kind2] (after `source .chromedeps/env.sh`).
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright";
import sharp from "sharp";
import { framedMarkup, heroMarkup, screenAlt } from "../src/desk/screens.ts";
import { screenImages as prevImages } from "../src/content/screens.generated.ts";

const root = process.cwd();
const outDir = path.join(root, "public/media/screens");
const tmpDir = path.join(root, ".tmp-media/screens");
const ffmpeg = "/opt/freebuff/ffmpeg/bin/ffmpeg";
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(tmpDir, { recursive: true });

const font = (file, family, weight, style = "normal") =>
  `@font-face{font-family:"${family}";src:url(data:font/woff2;base64,${fs.readFileSync(path.join(root, "public/fonts", file)).toString("base64")}) format("woff2");font-weight:${weight};font-style:${style};font-display:block}`;

const css = `
${font("instrument-sans-latin-wght-normal.woff2", "Instrument Sans", "400 700")}
${font("instrument-serif-latin-400-normal.woff2", "Instrument Serif", "400")}
${font("jetbrains-mono-latin-wght-normal.woff2", "JetBrains Mono", "400 700")}
${fs.readFileSync(path.join(root, "src/desk/screens.css"), "utf8")}
/* Studio backdrop for the single device frames: graphite to ink, faint grid. */
.studio {
  display: inline-block;
  position: relative;
  padding: 80px 70px 100px;
  background:
    linear-gradient(180deg, rgba(243,239,231,0.055) 0%, rgba(243,239,231,0) 40%),
    repeating-linear-gradient(0deg, rgba(243,239,231,0.04) 0 1px, transparent 1px 56px),
    repeating-linear-gradient(90deg, rgba(243,239,231,0.04) 0 1px, transparent 1px 56px),
    linear-gradient(180deg, #242830 0%, #14161a 58%, #0a0b0d 100%);
}
.studio::after {
  content: "";
  position: absolute;
  left: 10%;
  right: 10%;
  bottom: 26px;
  height: 44px;
  border-radius: 50%;
  background: radial-gradient(50% 100% at 50% 50%, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0) 100%);
  pointer-events: none;
}
`;

const kinds = ["inbox", "draft", "certificate", "memory", "activity", "route", "approved"];
const frames = ["laptop", "phone", "card"];
const only = process.argv[2] ? process.argv[2].split(",") : null;

const html = (body) => `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body class="render">${body}</body></html>`;

const browser = await chromium.launch({
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu", "--disable-crash-reporter"],
});
const ctx = await browser.newContext({ deviceScaleFactor: 3, viewport: { width: 1400, height: 1700 } });
const page = await ctx.newPage();

const entries = prevImages.map((e) => ({ ...e }));
/** CSS screen height used for each phone frame, so the hero can reuse it. */
const phoneHeights = {};

/** Phone frames are 400px wide; the height follows the screen content, so no blank space. */
async function phoneScreenHeight(kind) {
  await page.setContent(html(`<div class="studio">${framedMarkup(kind, "phone", { screenHeight: 800 })}</div>`), { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const need = await page.evaluate(() => {
    // Measure the real content: the inner .screen is clipped to the frame, so its own
    // scrollHeight is not reliable. Lay the screen out at its natural height instead.
    const screen = document.querySelector(".frame-screen .screen");
    screen.style.height = "auto";
    screen.parentElement.style.overflow = "visible";
    screen.parentElement.style.height = "auto";
    const h = screen.getBoundingClientRect().height;
    return h;
  });
  const h = Math.max(700, Math.ceil((need + 40) / 2) * 2);
  console.log(kind, "phone screen height", h, "content", need);
  return h;
}

/** Card height follows the content, so the last row is not cut and no blank area shows. */
async function cardScreenHeight(kind) {
  await page.setContent(html(framedMarkup(kind, "card")), { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const need = await page.evaluate(() => {
    const screen = document.querySelector(".frame--card .screen");
    screen.style.height = "auto";
    screen.style.overflow = "visible";
    return screen.getBoundingClientRect().height;
  });
  return Math.max(480, Math.ceil(need));
}

async function writeImage(png, name) {
  const webp = path.join(outDir, `${name}.webp`);
  const avif = path.join(outDir, `${name}.avif`);
  execFileSync(ffmpeg, ["-y", "-hide_banner", "-loglevel", "error", "-i", png, "-c:v", "libwebp", "-quality", "86", "-compression_level", "6", webp]);
  // Keep the alpha channel, so the rounded corners of a card stay transparent (no black
  // wedges). The ffmpeg AVIF encoder drops alpha; sharp (libavif) keeps it.
  await sharp(png).avif({ quality: 62, alphaQuality: 70 }).toFile(avif);
  return { webp, avif };
}

for (const kind of kinds) {
  if (only && !only.includes(kind)) continue;
  for (const frame of frames) {
    const studio = frame !== "card";
    const screenHeight =
      frame === "phone" ? await phoneScreenHeight(kind) : frame === "card" ? await cardScreenHeight(kind) : undefined;
    if (frame === "phone") phoneHeights[kind] = screenHeight;
    const markup = framedMarkup(kind, frame, { screenHeight });
    await page.setContent(html(studio ? `<div class="studio">${markup}</div>` : markup), { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    const el = page.locator(studio ? ".studio" : ".frame");
    const png = path.join(tmpDir, `${kind}-${frame}.png`);
    await el.screenshot({ path: png, omitBackground: !studio });
    const buf = fs.readFileSync(png);
    const width = buf.readUInt32BE(16);
    const height = buf.readUInt32BE(20);
    const { webp, avif } = await writeImage(png, `${kind}-${frame}`);
    const entry = { kind, frame, width, height, alt: screenAlt[kind] };
    const at = entries.findIndex((e) => e.kind === kind && e.frame === frame);
    if (at >= 0) entries[at] = entry;
    else entries.push(entry);
    console.log(kind, frame, width + "x" + height, (fs.statSync(webp).size / 1024).toFixed(0) + "KB webp", (fs.statSync(avif).size / 1024).toFixed(0) + "KB avif");
  }
}

// Hero: one composited image with both devices and one shadow.
let hero = null;
{
  const cssScreenHeight = phoneHeights.draft ?? 800;
  await page.setContent(html(heroMarkup(cssScreenHeight)), { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const png = path.join(tmpDir, "hero-set.png");
  await page.locator(".hero-shot").screenshot({ path: png });
  const buf = fs.readFileSync(png);
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  const { webp, avif } = await writeImage(png, "hero-set");
  hero = {
    name: "hero-set",
    width,
    height,
    alt: "FlowPoint desk on a laptop and a phone: the service inbox with a certificate request, and the draft reply with two cited sources and an Approve button. Sample data.",
  };
  console.log("hero-set", width + "x" + height, (fs.statSync(webp).size / 1024).toFixed(0) + "KB webp", (fs.statSync(avif).size / 1024).toFixed(0) + "KB avif");
}

await browser.close();

const ts = `// Generated by scripts/render-screens.mjs. Do not edit by hand.
export type ScreenImage = { kind: "inbox" | "draft" | "certificate" | "memory" | "activity" | "route" | "approved"; frame: "laptop" | "phone" | "card"; width: number; height: number; alt: string };
export const screenImages: ScreenImage[] = ${JSON.stringify(entries.filter((e) => kinds.includes(e.kind)), null, 2)};
export const heroImage: { name: "hero-set"; width: number; height: number; alt: string } = ${JSON.stringify(hero, null, 2)};
`;
fs.writeFileSync(path.join(root, "src/content/screens.generated.ts"), ts);
console.log("wrote", entries.filter((e) => kinds.includes(e.kind)).length, "entries");

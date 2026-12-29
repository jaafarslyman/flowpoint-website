// Records the silent 1280x720 desk walkthrough with Playwright video capture and
// encodes MP4 (H.264), WebM (VP9) and a WebP poster. All data is invented.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright";
import { screenMarkup } from "../src/desk/screens.ts";

const root = process.cwd();
const outDir = path.join(root, "public/media/video");
const tmpDir = path.join(root, ".tmp-media/video");
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(tmpDir, { recursive: true });
const ffmpeg = "/opt/freebuff/ffmpeg/bin/ffmpeg";

const font = (file, family, weight) =>
  `@font-face{font-family:"${family}";src:url(data:font/woff2;base64,${fs.readFileSync(path.join(root, "public/fonts", file)).toString("base64")}) format("woff2");font-weight:${weight};font-display:block}`;

const demoCss = `
${font("instrument-sans-latin-wght-normal.woff2", "Instrument Sans", "400 700")}
${font("instrument-serif-latin-400-normal.woff2", "Instrument Serif", "400")}
${font("jetbrains-mono-latin-wght-normal.woff2", "JetBrains Mono", "400 700")}
${fs.readFileSync(path.join(root, "src/desk/screens.css"), "utf8")}
html,body{margin:0;background:#0d0e11;width:1280px;height:720px;overflow:hidden;font-family:"Instrument Sans",Arial,sans-serif;color:#f3efe7}
.stage{position:relative;width:1280px;height:720px;overflow:hidden;background:radial-gradient(900px 520px at 18% 0%,#23262c 0%,#101114 62%,#0a0b0d 100%)}
.demo-top{position:absolute;left:56px;right:56px;top:26px;height:44px;display:flex;align-items:center;gap:14px}
.demo-brand{font-family:"Instrument Serif",Georgia,serif;font-size:27px;line-height:1}
.demo-brand i{font-family:"JetBrains Mono",monospace;font-style:normal;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:#9a9588;margin-left:6px}
.demo-sample{margin-left:4px;padding:4px 10px;border:1px solid rgba(243,239,231,.3);border-radius:999px;font-family:"JetBrains Mono",monospace;font-size:11px;letter-spacing:.05em;text-transform:uppercase}
.demo-steps{margin-left:auto;display:flex;gap:8px;font-size:13px;color:#8d897e}
.demo-steps span{padding:5px 11px;border-radius:999px;border:1px solid transparent}
.demo-steps span.on{color:#f3efe7;background:rgba(243,239,231,.1);border-color:rgba(243,239,231,.22)}
.demo-window{position:absolute;left:56px;top:86px;width:1168px;height:578px;border-radius:18px;overflow:hidden;background:#fbf9f4;box-shadow:0 30px 80px rgba(0,0,0,.55),0 2px 0 rgba(255,255,255,.06) inset;z-index:2}
.demo-window .screen{width:100%;height:100%}
.demo-window .screen__main{padding:16px 20px}
.demo-window .draft-head{padding:9px 16px}
.demo-window .draft-body{padding:10px 16px 0;font-size:14px;line-height:1.5}
.demo-window .draft-body p{margin-bottom:7px}
.demo-window .sources{margin:2px 16px 8px;padding:8px 12px;gap:6px}
.demo-window .source__doc{font-size:13px}
.demo-window .source__passage{font-size:12px;margin-top:0}
.demo-window .draft-actions{padding:8px 16px 10px}
.demo-window .btn-s{min-height:34px;padding:6px 14px}
.demo-window .thinking{top:96px}
.demo-window .inbox-row{opacity:1}
.demo-window .inbox-row.arrive{animation:arrive 1s cubic-bezier(.2,.8,.2,1) both}
@keyframes arrive{0%{opacity:0;transform:translateY(-16px) scale(.985);box-shadow:0 0 0 3px #ff4b1f}55%{opacity:1;transform:translateY(0) scale(1);box-shadow:0 0 0 3px #ff4b1f}100%{transform:none;box-shadow:0 1px 2px rgba(10,11,13,.04),0 6px 16px rgba(10,11,13,.05)}}
.demo-window .new-pill{position:absolute;top:-1px;left:14px;transform:translateY(-50%);background:#ff4b1f;color:#fff;font-family:"JetBrains Mono",monospace;font-size:10px;letter-spacing:.06em;text-transform:uppercase;padding:2px 8px;border-radius:999px}
.demo-window .inbox-list{position:relative}
.demo-window .draft{transition:opacity .3s}
.demo-window .draft.is-drafting .draft-body{opacity:.24}
.demo-window .draft.is-drafting .sources{opacity:0;transform:translateY(8px)}
.demo-window .draft.is-drafting .btn-s--ink{opacity:.4}
.demo-window .draft-body,.demo-window .sources,.demo-window .btn-s{transition:opacity .7s ease,transform .7s ease}
.demo-window .draft .sources{opacity:0;transform:translateY(10px)}
.demo-window .draft.is-ready .sources{opacity:1;transform:none}
.demo-window .thinking{position:absolute;left:18px;right:18px;top:118px;display:flex;align-items:center;gap:10px;padding:12px 14px;border:1px dashed #cfc8b8;border-radius:12px;background:#f8f5ee;color:#5a5c63;font-size:14px;opacity:0;transition:opacity .3s}
.demo-window .draft.is-drafting .thinking{opacity:1}
.demo-window .draft.is-ready .thinking{opacity:0;pointer-events:none}
.demo-window .spinner{width:15px;height:15px;border-radius:50%;border:2px solid #c9c3b6;border-top-color:#0a0b0d;animation:spin .8s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
.demo-window .btn-s--ink.approved{background:#2f6f62;border-color:#2f6f62;color:#fbf9f4}
.demo-window .btn-s--ink.clicked{transform:scale(.94)}
.demo-window .log-row.new-row{animation:newrow 1s ease both}
@keyframes newrow{0%{background:#fff3c4}100%{background:transparent}}
.demo-caption{position:absolute;left:56px;right:56px;bottom:16px;height:34px;display:flex;align-items:center;gap:12px;z-index:3;font-size:15px;color:#e7e2d6}
.demo-caption b{font-family:"JetBrains Mono",monospace;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#ff8a6b;font-weight:600}
.demo-caption .hint{margin-left:auto;color:#8d897e;font-size:12px;font-family:"JetBrains Mono",monospace}
.demo-cursor{position:absolute;left:0;top:0;width:30px;height:30px;z-index:60;pointer-events:none;transition:transform 1.1s cubic-bezier(.25,.8,.25,1);filter:drop-shadow(0 3px 4px rgba(0,0,0,.45));will-change:transform}
.demo-ring{position:absolute;left:0;top:0;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;border:3px solid #ff4b1f;background:rgba(255,75,31,.18);z-index:59;opacity:0;pointer-events:none;transform:scale(.3)}
.demo-ring.go{animation:ring .55s ease-out both}
@keyframes ring{0%{opacity:1;transform:scale(.35)}70%{opacity:1;transform:scale(1.15)}100%{opacity:0;transform:scale(1.35)}}
`;

const demoJs = `
const root = document.querySelector('.demo-window');
const cursor = document.querySelector('.demo-cursor');
const ring = document.querySelector('.demo-ring');
const caption = document.querySelector('.demo-caption');
const steps = [...document.querySelectorAll('.demo-steps span')];
const SCREENS = window.__SCREENS;
function setCaption(n, text, hint) {
  caption.innerHTML = '<b>Step ' + n + ' of 4</b><span>' + text + '</span><span class="hint">' + (hint || 'Sample data') + '</span>';
  steps.forEach((s, i) => s.classList.toggle('on', i === n - 1));
}
function setCursor(x, y, ms) {
  cursor.style.transitionDuration = (ms || 1100) + 'ms';
  cursor.style.transform = 'translate(' + (x - 4) + 'px,' + (y - 3) + 'px)';
}
function click(x, y) {
  ring.style.left = x + 'px';
  ring.style.top = y + 'px';
  ring.classList.remove('go');
  void ring.offsetWidth;
  ring.classList.add('go');
}
window.demo = {
  intro() {
    root.innerHTML = SCREENS.inbox;
    const rows = root.querySelectorAll('.inbox-row');
    rows[0].style.display = 'none';
    setCaption(1, 'A certificate request arrives in the service inbox.');
    setCursor(1040, 610, 0);
  },
  arrive() {
    const row = root.querySelectorAll('.inbox-row')[0];
    const pill = document.createElement('span');
    pill.className = 'new-pill';
    pill.textContent = 'New';
    row.style.position = 'relative';
    row.appendChild(pill);
    row.classList.add('arrive');
    row.style.display = 'grid';
    setGrow(row);
  },
  endInbox() {
    const row = root.querySelectorAll('.inbox-row')[0];
    row.classList.remove('arrive');
  },
  draftStart() {
    root.innerHTML = SCREENS.draft;
    const d = root.querySelector('.draft');
    d.classList.add('is-drafting');
    const bar = document.createElement('div');
    bar.className = 'thinking';
    bar.innerHTML = '<span class="spinner"></span><span>Reading the contract and the policy, then drafting the reply…</span>';
    d.appendChild(bar);
    setCaption(2, 'FlowPoint reads the request, drafts a reply and cites its sources.');
  },
  draftReady() {
    root.querySelector('.draft').classList.add('is-ready');
    root.querySelector('.draft').classList.remove('is-drafting');
  },
  approve() {
    const d = root.querySelector('.draft');
    const btn = d.querySelector('.btn-s--ink');
    const chip = d.querySelector('.draft-head .badge');
    btn.classList.add('clicked');
    setTimeout(() => btn.classList.remove('clicked'), 180);
    btn.classList.add('approved');
    btn.innerHTML = 'Approved <svg width="1em" height="1em" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-0.12em;margin-left:2px"><path d="M3 8.5l3.2 3.2L13 4.8"/></svg>';
    chip.className = 'badge badge--green';
    chip.innerHTML = '<svg width="1em" height="1em" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-0.12em;margin-right:4px"><path d="M3 8.5l3.2 3.2L13 4.8"/></svg>Approved by Dana W.';
    setCaption(3, 'A person reviews the draft and clicks Approve. FlowPoint never sends on its own.');
  },
  log() {
    root.innerHTML = SCREENS.log;
    const rows = root.querySelectorAll('.log-row');
    rows.forEach((r, i) => { if (i >= 3) r.classList.add('new-row'); });
    setCaption(4, 'The activity log records the request, the draft, the approval and who approved it.');
  },
  finish() {
    setCaption(4, 'Every step is on the record. Sample data — not a real agency or policy.', 'flowpoint');
    setCursor(1180, 660, 900);
  }
};
function setGrow(el) {}
`;

const html = `<!doctype html><html><head><meta charset="utf-8"><style>${demoCss}</style></head><body>
<div class="stage">
  <div class="demo-top">
    <span class="demo-brand">FlowPoint <i>desk</i></span>
    <span class="demo-sample">Sample data</span>
    <span class="demo-steps"><span>Inbox</span><span>Draft</span><span>Approve</span><span>Log</span></span>
  </div>
  <div class="demo-window"></div>
  <div class="demo-caption"></div>
  <div class="demo-ring"></div>
  <svg class="demo-cursor" viewBox="0 0 30 30" aria-hidden="true"><path d="M5 3 L5 24 L11 18.6 L15 27 L18.6 25.4 L14.7 17.2 L22.5 17 Z" fill="#fbf9f4" stroke="#0a0b0d" stroke-width="2" stroke-linejoin="round"/></svg>
</div>
<script>window.__SCREENS=${JSON.stringify({
  inbox: screenMarkup("inbox", "card"),
  draft: screenMarkup("draft", "card"),
  log: screenMarkup("activity", "card"),
})};</script>
<script>${demoJs}</script>
</body></html>`;

const browser = await chromium.launch({
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu", "--disable-crash-reporter"],
});
// Part 3: capture at deviceScaleFactor 2 and downscale to 1920x1080 below. The recordVideo
// size is in CSS pixels; the device scale factor makes the file 2560x1440. Giving the raw
// pixel size here left the page in the top-left corner of a grey frame.
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2, recordVideo: { dir: tmpDir, size: { width: 1280, height: 720 } } });
const page = await ctx.newPage();
await page.setContent(html, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);
const wait = (ms) => page.waitForTimeout(ms);

// Part 3 timeline, matched to the 22.2 s voice-over; the last frame holds 1.5 s after
// the final word. Slow cursor moves, visible click highlight.
await page.evaluate(() => window.demo.intro());
await wait(1500);
await page.evaluate(() => window.demo.arrive());
await wait(1300);
const rowBox = await page.locator(".inbox-row").first().boundingBox();
await page.evaluate(({ x, y }) => {
  const c = document.querySelector(".demo-cursor");
  c.style.transitionDuration = "1100ms";
  c.style.transform = `translate(${x - 4}px,${y - 3}px)`;
}, { x: rowBox.x + 320, y: rowBox.y + 44 });
await wait(1300);
await page.evaluate(({ x, y }) => {
  const r = document.querySelector(".demo-ring");
  r.style.left = x + "px"; r.style.top = y + "px"; r.classList.remove("go"); void r.offsetWidth; r.classList.add("go");
  window.demo.endInbox();
}, { x: rowBox.x + 320, y: rowBox.y + 44 });
await wait(1400);
await page.evaluate(() => window.demo.draftStart());
await wait(2000);
await page.evaluate(() => window.demo.draftReady());
await wait(2500);
const btnBox = await page.locator(".btn-s--ink").boundingBox();
const bx = btnBox.x + btnBox.width / 2, by = btnBox.y + btnBox.height / 2;
await page.evaluate(({ x, y }) => {
  const c = document.querySelector(".demo-cursor");
  c.style.transitionDuration = "1200ms";
  c.style.transform = `translate(${x - 4}px,${y - 3}px)`;
}, { x: bx, y: by });
await wait(2800);
await page.screenshot({ path: path.join(tmpDir, "poster.png") });
await page.evaluate(({ x, y }) => {
  const r = document.querySelector(".demo-ring");
  r.style.left = x + "px"; r.style.top = y + "px"; r.classList.remove("go"); void r.offsetWidth; r.classList.add("go");
  window.demo.approve();
}, { x: bx, y: by });
await wait(3300);
await page.evaluate(() => window.demo.log());
await wait(900);
const logBox = await page.locator(".log-row").nth(3).boundingBox();
await page.evaluate(({ x, y }) => {
  const c = document.querySelector(".demo-cursor");
  c.style.transitionDuration = "900ms";
  c.style.transform = `translate(${x - 4}px,${y - 3}px)`;
}, { x: logBox.x + 420, y: logBox.y + 20 });
await wait(3400);
await page.evaluate(() => window.demo.finish());
await wait(2800);

const video = page.video();
await ctx.close();
const webmIn = await video.path();
await browser.close();

// Part 3: poster is a sharp WebP at 1920px wide.
const poster = path.join(outDir, "desk-walkthrough-poster.webp");
execFileSync(ffmpeg, ["-y", "-hide_banner", "-loglevel", "error", "-i", path.join(tmpDir, "poster.png"), "-vf", "scale=1920:-2:flags=lanczos", "-c:v", "libwebp", "-quality", "84", poster]);

const voice = path.join(root, ".tmp-tts/voiceover.wav");
const audio = fs.existsSync(voice) ? ["-i", voice] : [];
const audioArgs = fs.existsSync(voice) ? ["-c:a", "aac", "-b:a", "128k", "-ar", "48000"] : ["-an"];

// 1080p MP4, H.264 + AAC 128k, <= 6 MB.
const mp4 = path.join(outDir, "desk-walkthrough-1080.mp4");
let mp4Crf = 26;
for (let i = 0; i < 6; i++) {
  execFileSync(ffmpeg, ["-y", "-hide_banner", "-loglevel", "error", "-i", webmIn, ...audio, "-vf", "fps=30,scale=1920:1080:flags=lanczos,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", String(mp4Crf), "-profile:v", "high", "-movflags", "+faststart", ...audioArgs, mp4]);
  const size = fs.statSync(mp4).size;
  console.log("mp4-1080 crf", mp4Crf, (size / 1024 / 1024).toFixed(2) + " MB");
  if (size <= 6 * 1024 * 1024) break;
  mp4Crf += 3;
}
// 720p MP4 for mobile, <= 3.5 MB.
const mp4Mobile = path.join(outDir, "desk-walkthrough-720.mp4");
let mp4mCrf = 28;
for (let i = 0; i < 6; i++) {
  execFileSync(ffmpeg, ["-y", "-hide_banner", "-loglevel", "error", "-i", webmIn, ...audio, "-vf", "fps=30,scale=1280:720:flags=lanczos,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", String(mp4mCrf), "-profile:v", "high", "-movflags", "+faststart", ...audioArgs, mp4Mobile]);
  const size = fs.statSync(mp4Mobile).size;
  console.log("mp4-720 crf", mp4mCrf, (size / 1024 / 1024).toFixed(2) + " MB");
  if (size <= 3.5 * 1024 * 1024) break;
  mp4mCrf += 3;
}
// WebM VP9 + Opus.
const webmOut = path.join(outDir, "desk-walkthrough.webm");
let vp9Crf = 36;
for (let i = 0; i < 6; i++) {
  const audioV = fs.existsSync(voice) ? ["-c:a", "libopus", "-b:a", "96k"] : ["-an"];
  execFileSync(ffmpeg, ["-y", "-hide_banner", "-loglevel", "error", "-i", webmIn, ...audio, "-vf", "fps=30,scale=1920:1080:flags=lanczos,format=yuv420p", "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", String(vp9Crf), "-row-mt", "1", "-cpu-used", "2", "-g", "120", ...audioV, webmOut]);
  const size = fs.statSync(webmOut).size;
  console.log("webm crf", vp9Crf, (size / 1024 / 1024).toFixed(2) + " MB");
  if (size <= 6 * 1024 * 1024) break;
  vp9Crf += 4;
}
// Remove the old silent cut so no stale file is served.
for (const stale of ["desk-walkthrough.mp4"]) {
  const p = path.join(outDir, stale);
  if (fs.existsSync(p)) fs.rmSync(p);
}
// WebVTT captions, off by default; the CC button is the only place the text appears.
const vtt = `WEBVTT\n\n00:00:00.000 --> 00:00:05.500\nHere is one sample certificate request. It arrives by email.\n\n00:00:05.500 --> 00:00:12.900\nFlowPoint reads it, finds the missing fields, and drafts a reply with its sources shown.\n\n00:00:12.900 --> 00:00:16.200\nA person checks the draft and clicks Approve. Nothing is sent without that approval.\n\n00:00:16.200 --> 00:00:22.160\nThe log records every step, and who approved it. All names, policies, and numbers in this video are sample data.\n`;
fs.writeFileSync(path.join(outDir, "desk-walkthrough.vtt"), vtt);
console.log("video source:", webmIn);

// Generate static 1200x630 SVG sources in design/og/ and PNG social images in public/og/.
// PNG export uses @resvg/resvg-js so the fonts stay crisp and the size is exact.
import fs from "node:fs";
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";

const pages = [
  { file: "home", kicker: "FLOWPOINT AI", lines: ["Commercial insurance", "runs on email.", "FlowPoint runs the inbox."] },
  { file: "product", kicker: "FLOWPOINT AI / PRODUCT", lines: ["How FlowPoint works.", "The reading, the chasing,", "the first draft."] },
  { file: "packages", kicker: "FLOWPOINT AI / PACKAGES", lines: ["Start with one desk.", "$300 per month.", "$1,000 setup."] },
  { file: "trust", kicker: "FLOWPOINT AI / THE SIGN-OFF RULE", lines: ["FlowPoint never states", "coverage on its own.", "A person approves."] },
  { file: "book", kicker: "FLOWPOINT AI / BOOK A CALL", lines: ["Thirty minutes.", "We look at your inbox.", "No slides."] },
  { file: "workload-check", kicker: "FLOWPOINT AI / FREE CHECK", lines: ["Eight questions.", "No login.", "A number you can argue with."] },
  { file: "about", kicker: "FLOWPOINT AI / ABOUT", lines: ["Small on purpose.", "One narrow job:", "the inbox desk."] },
  { file: "contact", kicker: "FLOWPOINT AI / CONTACT", lines: ["Write to us.", "A person reads", "every message."] },
];

const escape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function svg(page) {
  const lines = page.lines
    .map(
      (line, i) =>
        `<text x="84" y="${268 + i * 84}" font-family="Instrument Serif" font-size="72" fill="#F3EFE7">${escape(line)}</text>`,
    )
    .join("\n  ");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img" aria-label="FlowPoint AI">
  <rect width="1200" height="630" fill="#0A0B0D"/>
  <path d="M0 0 H1200 M0 630 H1200" stroke="#2A2C30" stroke-width="1"/>
  <text x="84" y="96" font-family="JetBrains Mono, 'Courier New', monospace" font-size="20" letter-spacing="3" fill="#F3EFE7" opacity="0.7">${escape(page.kicker)}</text>
  ${lines}
  <g transform="translate(940 430) rotate(-6)" opacity="0.95">
    <rect x="0" y="0" width="200" height="92" rx="4" fill="none" stroke="#FF4B1F" stroke-width="4"/>
    <rect x="7" y="7" width="186" height="78" rx="2" fill="none" stroke="#FF4B1F" stroke-width="1.4"/>
    <text x="100" y="58" text-anchor="middle" font-family="Instrument Serif" font-size="38" font-weight="700" letter-spacing="2" fill="#FF4B1F">APPROVED</text>
  </g>
  <text x="84" y="572" font-family="'Courier New', monospace" font-size="18" letter-spacing="2" fill="#F3EFE7" opacity="0.65">FLOWPOINT.SBS</text>
  <g transform="translate(1018 48) scale(0.108)" fill="none" stroke="#F3EFE7" stroke-width="24" stroke-linecap="round" stroke-linejoin="round">
    <path d="M225.3 108.9 Q249 94 272.7 108.9 L355.3 161.1 Q379 176 379 204 L379 273 Q379 301 355.3 315.9 L272.7 368.1 Q249 383 225.3 368.1 L142.7 315.9 Q119 301 119 273 L119 204 Q119 176 142.7 161.1 Z"/>
    <path d="M286.5 265.6 A73.8 73.8 0 0 0 220.7 198.6"/>
    <path d="M326.4 262.1 A113.8 113.8 0 0 0 224.9 158.8"/>
    <circle cx="213" cy="272" r="45" fill="#F3EFE7" stroke="none"/>
  </g>
</svg>
`;
}

const designDir = path.join("design", "og");
const publicDir = path.join("public", "og");
fs.mkdirSync(designDir, { recursive: true });
fs.mkdirSync(publicDir, { recursive: true });
for (const page of pages) {
  const out = svg(page);
  fs.writeFileSync(path.join(designDir, `${page.file}.svg`), out);
  const fontDir = path.join("design", "og", "fonts");
  const png = new Resvg(out, {
    fitTo: { mode: "width", value: 1200 },
    font: {
      loadSystemFonts: false,
      defaultFontFamily: "Instrument Serif",
      fontFiles: ["InstrumentSerif-Regular.ttf", "InstrumentSans.ttf", "JetBrainsMono.ttf"].map((f) => path.join(fontDir, f)),
    },
  })
    .render()
    .asPng();
  fs.writeFileSync(path.join(publicDir, `${page.file}.png`), png);
}
console.log(`Wrote ${pages.length} OG images (SVG in design/og, PNG 1200x630 in public/og).`);

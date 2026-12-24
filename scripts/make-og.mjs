// Generate static 1200x630 SVG social images into design/og/ and public/og/.
// PNG export is a TODO(owner) item: social platforms need PNG or JPG before launch.
import fs from "node:fs";
import path from "node:path";

const pages = [
  { file: "home", kicker: "FLOWPOINT AI", lines: ["Commercial insurance", "runs on email.", "FlowPoint runs the inbox."] },
  { file: "product", kicker: "FLOWPOINT AI / PRODUCT", lines: ["How FlowPoint works.", "The reading, the chasing,", "the first draft."] },
  { file: "packages", kicker: "FLOWPOINT AI / PACKAGES", lines: ["Start with one desk.", "$300 per month.", "$1,000 setup."] },
  { file: "trust", kicker: "FLOWPOINT AI / THE SIGN-OFF RULE", lines: ["FlowPoint never states", "coverage on its own.", "A person approves."] },
  { file: "book", kicker: "FLOWPOINT AI / BOOK A CALL", lines: ["Thirty minutes.", "We look at your inbox.", "No slides."] },
  { file: "workload-check", kicker: "FLOWPOINT AI / FREE CHECK", lines: ["Six taps.", "No login.", "A number you can argue with."] },
];

const escape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function svg(page) {
  const lines = page.lines
    .map(
      (line, i) =>
        `<text x="84" y="${268 + i * 84}" font-family="Georgia, 'Times New Roman', serif" font-size="72" fill="#F3EFE7">${escape(line)}</text>`,
    )
    .join("\n  ");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img" aria-label="FlowPoint AI">
  <rect width="1200" height="630" fill="#0A0B0D"/>
  <path d="M0 0 H1200 M0 630 H1200" stroke="#2A2C30" stroke-width="1"/>
  <text x="84" y="96" font-family="'Courier New', monospace" font-size="20" letter-spacing="3" fill="#F3EFE7" opacity="0.7">${escape(page.kicker)}</text>
  ${lines}
  <g transform="translate(940 430) rotate(-6)" opacity="0.95">
    <rect x="0" y="0" width="200" height="92" rx="4" fill="none" stroke="#FF4B1F" stroke-width="4"/>
    <rect x="7" y="7" width="186" height="78" rx="2" fill="none" stroke="#FF4B1F" stroke-width="1.4"/>
    <text x="100" y="58" text-anchor="middle" font-family="Georgia, serif" font-size="38" font-weight="700" letter-spacing="2" fill="#FF4B1F">APPROVED</text>
  </g>
  <text x="84" y="572" font-family="'Courier New', monospace" font-size="18" letter-spacing="2" fill="#F3EFE7" opacity="0.65">FLOWPOINT.SBS</text>
  <rect x="1084" y="44" width="32" height="32" fill="#FF4B1F"/>
</svg>
`;
}

for (const page of pages) {
  const out = svg(page);
  const designDir = path.join("design", "og");
  const publicDir = path.join("public", "og");
  fs.mkdirSync(designDir, { recursive: true });
  fs.mkdirSync(publicDir, { recursive: true });
  fs.writeFileSync(path.join(designDir, `${page.file}.svg`), out);
  fs.writeFileSync(path.join(publicDir, `${page.file}.svg`), out);
}
console.log(`Wrote ${pages.length} OG SVG sources to design/og and public/og.`);

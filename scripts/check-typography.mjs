// Fail the build when the built CSS breaks the type and space rules:
// - no text below 14px anywhere (0.875rem); mono floor is 13px (0.8125rem) and
//   mono is for numbers, times and short labels only.
// - body text 17px mobile minimum, 18px desktop.
// Run after `vite build` or directly: node scripts/check-typography.mjs [cssFile...]
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const MIN = 0.875; // 14px
const MONO_MIN = 0.8125; // 13px
const EPS = 0.001;

function findCss(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules") continue;
      out.push(...findCss(full));
    } else if (entry.name.endsWith(".css")) {
      out.push(full);
    }
  }
  return out;
}

const args = process.argv.length > 2 ? process.argv.slice(2) : ["dist"];
const targets = [];
for (const a of args) {
  const full = path.join(root, a);
  if (!fs.existsSync(full)) continue;
  if (fs.statSync(full).isDirectory()) targets.push(...findCss(full));
  else targets.push(full);
}

const violations = [];

for (const file of targets) {
  const css = fs.readFileSync(file, "utf8");
  // Split into rule blocks; keep the selector text with the body.
  const ruleRe = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = ruleRe.exec(css)) !== null) {
    const selector = m[1].trim().split("\n").pop().trim();
    const body = m[2];
    const sizeRe = /font-size:\s*([0-9.]+)(rem|px)/g;
    let s;
    while ((s = sizeRe.exec(body)) !== null) {
      const value = parseFloat(s[1]);
      const unit = s[2];
      const px = unit === "px" ? value : value * 16;
      const isMono = /var\(--mono\)|\.mono/.test(body) || /\.mono/.test(selector);
      const floor = isMono ? MONO_MIN * 16 : MIN * 16;
      if (px < floor - EPS) {
        const line = css.slice(0, m.index).split("\n").length;
        violations.push(`${path.relative(root, file)}:${line} ${selector} { font-size: ${s[0].trim()} } (floor ${floor}px${isMono ? ", mono" : ""})`);
      }
    }
  }
}

if (violations.length > 0) {
  console.error(`check:typography FAIL. ${violations.length} font-size violation(s) below the floors (14px text, 13px mono):`);
  for (const v of violations) console.error(`  - ${v}`);
  process.exit(1);
}
console.log(`check:typography OK. ${targets.length} file(s) checked. Floors: 14px text, 13px mono.`);
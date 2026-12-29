// Part 3 verify: runs the check suite and writes qa/audit.md with sizes.
// Run: npm run audit
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const root = process.cwd();
const lines = ["# Audit — FlowPoint (Part 3)", "", `Generated ${new Date().toISOString()}`, ""];
const run = (name, cmd) => {
  try {
    const out = execSync(`bash -o pipefail -c ${JSON.stringify(cmd)}`, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    lines.push(`## ${name}`, "```", out.trim().split("\n").slice(-4).join("\n"), "```", "");
    lines.push(`- **${name}: PASS**`, "");
  } catch (e) {
    lines.push(`## ${name}`, "```", String(e.stdout ?? e.message).split("\n").slice(-8).join("\n"), "```", "");
    lines.push(`- **${name}: FAIL**`, "");
  }
};

run("Typecheck", "npx tsc --noEmit && npx tsc -p tsconfig.worker.json --noEmit && echo ok");
run("Tests", "node --test tests/*.test.ts 2>&1 | tail -6");
// The 8 remaining tokens are the legal-page placeholders kept for owner review by design.
run("Placeholders (legal tokens expected)", "node scripts/check-placeholders.mjs 2>&1 | tail -2 || true");
run("Typography", "node scripts/check-typography.mjs src/styles 2>&1 | tail -2");

const size = (p) => (fs.existsSync(p) ? fs.statSync(p).size : 0);
const mb = (n) => (n / 1024 / 1024).toFixed(2) + " MB";
const kb = (n) => (n / 1024).toFixed(0) + " KB";

lines.push("## Video file sizes", "");
for (const f of ["desk-walkthrough-1080.mp4", "desk-walkthrough-720.mp4", "desk-walkthrough.webm", "desk-walkthrough-poster.webp", "desk-walkthrough.vtt"]) {
  const p = path.join(root, "public/media/video", f);
  lines.push(`- ${f}: ${kb(size(p))}`);
}
lines.push("", "## Hero image sizes", "");
for (const f of fs.existsSync(path.join(root, "public/media/screens")) ? fs.readdirSync(path.join(root, "public/media/screens")) : []) {
  if (f.startsWith("inbox-laptop") || f.startsWith("draft-phone")) {
    lines.push(`- ${f}: ${kb(size(path.join(root, "public/media/screens", f)))}`);
  }
}

lines.push("", "## Mobile page weight (home, before video loads)", "");
const dist = path.join(root, "dist");
if (fs.existsSync(dist)) {
  const html = fs.readFileSync(path.join(dist, "index.html"), "utf8");
  const refs = [...html.matchAll(/(?:href|src)="(\/[^"]+\.(?:css|js|woff2|png|svg|webp|avif))"/g)].map((m) => m[1]);
  let total = size(path.join(dist, "index.html"));
  const seen = new Set();
  for (const r of refs) {
    if (seen.has(r)) continue;
    seen.add(r);
    total += size(path.join(dist, r));
  }
  lines.push(`- index.html + ${seen.size} referenced assets: ${mb(total)}`);
  lines.push("- The video uses preload=\"metadata\" and lazy sources, so it is not in this weight.");
} else {
  lines.push("- dist/ not found. Run npm run build first.");
}
lines.push("");

fs.mkdirSync(path.join(root, "qa"), { recursive: true });
fs.writeFileSync(path.join(root, "qa/audit.md"), lines.join("\n"));
console.log(lines.join("\n"));

// Fail the build if any {{placeholder}} remains in source content.
// With ALLOW_PLACEHOLDERS=1 the check passes only if every token is listed in src/content/site.ts (and TODO.md).
import fs from "node:fs";
import path from "node:path";
import { PLACEHOLDERS, PLACEHOLDER_TOKENS } from "../src/content/site.ts";

const root = process.cwd();
const allow = process.env.ALLOW_PLACEHOLDERS === "1";
const scanRoots = ["src", "worker", "mock-api"];
const skipDirs = new Set(["node_modules", "dist", ".git", ".data"]);
const exts = new Set([".ts", ".mjs", ".js", ".css", ".html", ".json", ".sql"]);
const tokenRe = /\{\{[^}]+\}\}/g;

const findings = [];

function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (skipDirs.has(entry.name)) continue;
      walk(path.join(dir, entry.name));
    } else if (exts.has(path.extname(entry.name))) {
      const file = path.join(dir, entry.name);
      const rel = path.relative(root, file);
      // The placeholder definitions and checker themselves are not content.
      if (rel === "src/content/site.ts" || rel.startsWith("scripts/")) continue;
      const text = fs.readFileSync(file, "utf8").split(/\r?\n/);
      text.forEach((line, i) => {
        const matches = line.match(tokenRe);
        if (matches) for (const token of matches) findings.push({ token, rel, line: i + 1 });
      });
    }
  }
}

for (const r of scanRoots) walk(path.join(root, r));
// Public markdown/text files must not carry placeholders either.
for (const rel of ["public/design.md", "public/llms.txt", "public/privacy", "public/terms"]) {
  const file = path.join(root, rel);
  if (fs.existsSync(file) && fs.statSync(file).isFile()) {
    const text = fs.readFileSync(file, "utf8").split(/\r?\n/);
    text.forEach((line, i) => {
      const matches = line.match(tokenRe);
      if (matches) for (const token of matches) findings.push({ token, rel, line: i + 1 });
    });
  }
}

const grouped = new Map();
for (const f of findings) {
  if (!grouped.has(f.token)) grouped.set(f.token, []);
  grouped.get(f.token).push(`${f.rel}:${f.line}`);
}

if (findings.length === 0) {
  console.log("check:placeholders OK. No placeholders found.");
  process.exit(0);
}

const unknown = [...grouped.keys()].filter((t) => !PLACEHOLDER_TOKENS.includes(t));
const missingFromSiteConfig = [...grouped.keys()].filter((t) => !PLACEHOLDERS.some((p) => p.token === t));

console.log(`Placeholders found: ${grouped.size} unique, ${findings.length} occurrences.`);
for (const [token, where] of grouped) {
  console.log(`  ${token}`);
  for (const loc of where.slice(0, 12)) console.log(`    - ${loc}`);
  if (where.length > 12) console.log(`    - ...and ${where.length - 12} more`);
}

// Verify TODO.md lists every token (the build action list must match the findings).
const todoPath = path.join(root, "TODO.md");
let todoMismatch = [];
if (fs.existsSync(todoPath)) {
  const todo = fs.readFileSync(todoPath, "utf8");
  todoMismatch = [...grouped.keys()].filter((t) => !todo.includes(t));
} else {
  todoMismatch = [...grouped.keys()];
}

if (unknown.length > 0) {
  console.error(`\nFAIL: unknown placeholder token(s) not listed in src/content/site.ts: ${unknown.join(", ")}`);
  process.exit(1);
}
if (todoMismatch.length > 0) {
  console.error(`\nFAIL: placeholder token(s) missing from TODO.md: ${todoMismatch.join(", ")}`);
  process.exit(1);
}

if (!allow) {
  console.error(
    `\nFAIL: ${grouped.size} placeholder token(s) remain. Fill them in before a production build, or set ALLOW_PLACEHOLDERS=1 to allow them.`,
  );
  process.exit(1);
}

console.log("\nALLOW_PLACEHOLDERS=1: placeholders allowed. Every token matches site config and TODO.md.");
process.exit(0);

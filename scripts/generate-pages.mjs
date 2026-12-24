// Render every route to static HTML at the project root so Vite can serve and build it.
// Source of truth: src/pages/routes.ts. Run before `vite dev` and `vite build`.
import fs from "node:fs";
import path from "node:path";
import { ROUTES, INDEXABLE_PATHS } from "../src/pages/routes.ts";
import { PLACEHOLDERS, SITE_URL } from "../src/content/site.ts";

const root = process.cwd();

/** Wrap {{placeholders}} in visible <mark> tags inside text nodes only. */
function highlightPlaceholders(html) {
  return html.replace(
    /(<script\b[^>]*>[\s\S]*?<\/script>)|(<style\b[^>]*>[\s\S]*?<\/style>)|(<[^>]+>)|([^<]+)/gi,
    (match, script, style, tag, text) => {
      if (script || style || tag) return match;
      return text.replace(/\{\{[^}]+\}\}/g, (token) => {
        const safe = token.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
        return `<mark class="placeholder" data-placeholder="${safe}">${safe}</mark>`;
      });
    },
  );
}

function writeFile(rel, contents) {
  const full = path.join(root, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, contents);
}

const written = [];
const tokensSeen = new Set();
const tokenRe = /\{\{[^}]+\}\}/g;

for (const route of ROUTES) {
  let html = route.render();
  const rawTokens = html.match(tokenRe) ?? [];
  for (const t of rawTokens) tokensSeen.add(t);
  html = highlightPlaceholders(html);
  if (!html.startsWith("<!doctype html>")) throw new Error(`Route ${route.path} did not render a full document`);
  writeFile(route.file, html);
  written.push(route.file);
  for (const alias of route.aliases ?? []) {
    writeFile(alias, html);
    written.push(alias);
  }
}

// sitemap.xml from indexable routes
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${INDEXABLE_PATHS.map((p) => `  <url><loc>${SITE_URL}${p}</loc></url>`).join("\n")}
</urlset>
`;
writeFile("public/sitemap.xml", sitemap);

// Placeholders listed in the content config but not present in any rendered page are noted.
const configured = new Set(PLACEHOLDERS.map((p) => p.token));
const unrendered = [...configured].filter((t) => !tokensSeen.has(t));
console.log(`Generated ${written.length} HTML files for ${ROUTES.length} routes.`);
console.log(`Placeholders present in rendered pages: ${tokensSeen.size}. Configured: ${configured.size}.`);
if (unrendered.length > 0) {
  console.log(`Configured but not rendered (ok if conditional): ${unrendered.length}`);
}

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { ROUTES, INDEXABLE_PATHS } from "../src/pages/routes.ts";
import { renderHome } from "../src/pages/home.ts";
import { renderProduct } from "../src/pages/product.ts";
import { renderBook } from "../src/pages/book.ts";
import { renderWorkloadCheck } from "../src/pages/workloadCheck.ts";
import { renderAbout } from "../src/pages/about.ts";
import { renderContact } from "../src/pages/contact.ts";
import { renderPrivacy, renderTerms } from "../src/pages/legal.ts";
import { renderTrust } from "../src/pages/trust.ts";
import { renderFaq } from "../src/pages/faq.ts";

const root = process.cwd();

test("colophon, kit and public design.md are gone from routes, sitemap and llms.txt", () => {
  const paths = ROUTES.map((r) => r.path);
  assert.equal(paths.includes("/colophon/"), false);
  assert.equal(paths.includes("/_kit/"), false);
  assert.equal(INDEXABLE_PATHS.includes("/colophon/"), false);

  const sitemap = fs.readFileSync(path.join(root, "public/sitemap.xml"), "utf8");
  assert.equal(sitemap.includes("colophon"), false);
  assert.equal(sitemap.includes("_kit"), false);
  assert.equal(fs.existsSync(path.join(root, "public/design.md")), false);
  assert.equal(fs.existsSync(path.join(root, "docs/design.md")), true);

  const llms = fs.readFileSync(path.join(root, "public/llms.txt"), "utf8");
  assert.equal(llms.toLowerCase().includes("design.md"), false);
  assert.equal(llms.toLowerCase().includes("design brief"), false);
  assert.equal(llms.includes("/colophon"), false);
  assert.equal(llms.includes("/_kit"), false);
});

test("footer has Site, Company and Legal with the required links and no Colophon", () => {
  const html = renderHome();
  const footer = html.slice(html.indexOf("<footer"), html.indexOf("</footer>"));
  for (const heading of ["Site", "Company", "Legal"]) {
    assert.ok(footer.includes(`<h2 class="footer-heading">${heading}</h2>`), `missing footer heading ${heading}`);
  }
  for (const label of ["Product", "Packages", "Trust", "FAQ", "Workload check", "About", "Contact", "Privacy", "Terms", "Unsubscribe"]) {
    assert.ok(footer.includes(`>${label}</a>`), `missing footer link ${label}`);
  }
  assert.equal(footer.includes("Colophon"), false);
  assert.equal(html.includes('href="/colophon/"'), false);
  assert.equal(html.includes('href="/_kit/"'), false);
});

test("about founder sentence and contact reply time are final, with no tokens", () => {
  const about = renderAbout();
  assert.ok(about.includes("FlowPoint is built by Jaafar Slyman, who sets up and supports every desk himself."));
  assert.equal(about.includes("FlowPoint is built by Jaafar."), false);
  assert.equal(about.includes("{{"), false);

  const contact = renderContact();
  assert.ok(contact.includes("usually within one business day."));
  assert.equal(contact.includes("{{"), false);
  assert.equal(contact.includes("CONFIRM"), false);
});

test("only the legal pages keep {{...}} tokens", () => {
  const nonLegal = [renderHome(), renderProduct(), renderBook(), renderWorkloadCheck(), renderAbout(), renderContact(), renderTrust(), renderFaq()];
  for (const html of nonLegal) {
    assert.equal(/\{\{[^}]+\}\}/.test(html), false, "non-legal page still has a token");
  }
  const legal = renderPrivacy() + renderTerms();
  const tokens = new Set(legal.match(/\{\{[^}]+\}\}/g) ?? []);
  assert.ok(tokens.size > 0, "legal placeholders should remain for owner review");
  for (const token of tokens) {
    assert.ok(token === "{{LEGAL_UPDATED_DATE}}" || token.startsWith("{{CONFIRM:") || ["{{OTHER_SUBPROCESSORS}}", "{{RETENTION_PERIOD}}", "{{LIABILITY_CAP}}", "{{GOVERNING_STATE}}", "{{VENUE}}"].includes(token), `unexpected legal token ${token}`);
  }
});

test("header: no squiggle wordmark, mobile menu has Close and primary Book a call", () => {
  const html = renderHome();
  assert.equal(html.includes("brand-flow"), false);
  const menu = html.slice(html.indexOf('id="mobile-menu"'), html.indexOf("</header>"));
  assert.ok(menu.includes("data-menu-close"));
  assert.ok(menu.includes(">Close</button>"));
  assert.ok(menu.includes('class="btn btn--primary" href="/book/"'));
});

test("sticky mobile CTA is not rendered on /book/ and /workload-check/", () => {
  assert.ok(renderHome().includes("data-mobile-cta"));
  assert.equal(renderBook().includes("data-mobile-cta"), false);
  assert.equal(renderWorkloadCheck().includes("data-mobile-cta"), false);
});

test("booking widget markup: call panel, mobile stepper, 8s banner hooks", () => {
  const book = renderBook();
  assert.ok(book.includes("What happens on the call"));
  assert.ok(book.includes('class="booking-steps booking-steps--mobile"'));
  assert.ok(book.includes("data-booking-fallback"));
  assert.ok(renderHome().includes("data-booking-fallback"));
  const script = fs.readFileSync(path.join(root, "src/scripts/book.ts"), "utf8");
  assert.ok(script.includes("America/New_York"), "timezone fallback must be America/New_York");
  assert.ok(script.includes("8000"), "slow calendar banner at 8 seconds");
});

test("workload check: new lede, result note and Book a call, hours-led and neutral email note", () => {
  const wc = renderWorkloadCheck();
  assert.ok(wc.includes("Eight questions, then where to send the result. No login."));
  assert.ok(wc.includes("Certificates are usually the smallest part of an agency's service inbox. On a call we measure the whole inbox, not just certificates."));
  assert.ok(wc.includes('<a class="btn btn--primary" href="/book/">Book a call</a>'));
  const script = fs.readFileSync(path.join(root, "src/scripts/workload.ts"), "utf8");
  assert.ok(script.includes('classList.toggle("is-hours-led", result.cost < 150)'));
  assert.ok(script.includes('classList.toggle("is-note", !emailed)'));
  assert.equal(script.includes('classList.toggle("is-error", !emailed)'), false);
});

test("home: how-story, three lanes and full-width sim footer divider", () => {
  const html = renderHome();
  assert.ok(html.includes("data-how-story"));
  assert.equal((html.match(/data-how-step>/g) ?? []).length, 4);
  assert.equal((html.match(/data-lane="/g) ?? []).length, 3);
  // The footer divider sits outside the padded panel so it spans the whole card.
  assert.ok(html.includes("</div>\n    <p class=\"sim-footer\">"));
});

test("product: word strip, four cards, two CTA bands", () => {
  const html = renderProduct();
  for (const word of ["Reads", "Chases", "Drafts", "Routes", "Approved"]) {
    assert.ok(html.includes(`</span><span>${word}</span></li>`), `strip missing ${word}`);
  }
  assert.equal((html.match(/class="verb-card"/g) ?? []).length, 4);
  assert.equal((html.match(/class="cta-band"/g) ?? []).length, 2);
  assert.equal(html.includes("prose-section--verbs"), true);
});

test("OG images: 8 PNGs at 1200x630 and meta tags point at PNG", () => {
  const pages: Record<string, string> = {
    home: renderHome(),
    product: renderProduct(),
    packages: renderBook(), // only need a page with a known OG; checked below separately
    trust: renderBook(),
    "workload-check": renderWorkloadCheck(),
    book: renderBook(),
    about: renderAbout(),
    contact: renderContact(),
  };
  for (const name of ["home", "product", "packages", "trust", "workload-check", "book", "about", "contact"]) {
    const file = path.join(root, "public/og", `${name}.png`);
    assert.ok(fs.existsSync(file), `missing ${file}`);
    const buf = fs.readFileSync(file);
    assert.equal(buf.toString("ascii", 1, 4), "PNG");
    assert.equal(buf.readUInt32BE(16), 1200);
    assert.equal(buf.readUInt32BE(20), 630);
  }
  for (const [name, html] of Object.entries(pages)) {
    if (name === "packages" || name === "trust") continue;
    assert.ok(html.includes(`/og/${name}.png"`), `${name} og:image should be PNG`);
    assert.ok(html.includes(`name="twitter:image" content="https://flowpoint.sbs/og/${name}.png"`), `${name} twitter:image should be PNG`);
  }
  assert.ok(fs.readFileSync(path.join(root, "src/pages/packages.ts"), "utf8").includes('og: "packages"'));
  assert.ok(fs.readFileSync(path.join(root, "src/pages/trust.ts"), "utf8").includes('og: "trust"'));
});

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
import { renderPackages } from "../src/pages/packages.ts";
import { renderNotFound } from "../src/pages/misc.ts";
import { screenImages } from "../src/content/screens.generated.ts";
import { photos } from "../src/content/photos.generated.ts";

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
  // The menu is a sibling AFTER </header>: a fixed panel inside the backdrop-filtered
  // header would collapse to header height.
  const menuStart = html.indexOf('id="mobile-menu"');
  assert.ok(menuStart > html.indexOf("</header>"), "menu must render outside the header element");
  const menu = html.slice(menuStart, html.indexOf("</main>"));
  assert.ok(menu.includes("data-menu-close"));
  assert.ok(menu.includes(">Close</button>"));
  assert.ok(menu.includes('class="btn btn--primary" href="/book/"'));
  for (const label of ["Product", "Packages", "Trust", "FAQ", "Workload check", "About", "Contact"]) {
    assert.ok(menu.includes(`>${label}</a>`), `mobile menu missing ${label}`);
  }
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
  assert.equal((html.match(/data-how-step>/g) ?? []).length, 5);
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

test("media: 21 screens in WebP and AVIF, each labelled sample data with size and alt", () => {
  assert.equal(screenImages.length, 21);
  for (const s of screenImages) {
    assert.ok(s.width > 0 && s.height > 0, `${s.kind}-${s.frame} needs dimensions`);
    assert.ok(s.alt.includes("Sample data"), `${s.kind}-${s.frame} alt must say Sample data`);
    for (const ext of ["webp", "avif"]) {
      const file = path.join(root, `public/media/screens/${s.kind}-${s.frame}.${ext}`);
      assert.ok(fs.existsSync(file) && fs.statSync(file).size > 1000, `missing ${file}`);
    }
  }
});

test("home: hero devices, video section with captions, 3D host, no photo bands", () => {
  const html = renderHome();
  // Part 3: the hero is one composited image set, not two separate device renders.
  assert.ok(html.includes("/media/screens/hero-set.avif") && html.includes("/media/screens/hero-set.webp"));
  assert.equal(html.includes("hero-device--"), false);
  assert.equal((html.match(/data-lane="/g) ?? []).length, 3);
  assert.ok(html.includes('id="see-the-desk"') && html.includes("See the desk run."));
  assert.ok(html.includes('preload="metadata"') && html.includes("playsinline") && html.includes("controls"));
  assert.equal(html.includes("loop"), false);
  assert.ok(html.includes('controlsList="nodownload"'));
  assert.ok(html.includes('kind="captions"') && html.includes("desk-walkthrough.vtt"));
  assert.equal(html.includes("video-transcript"), false);
  assert.ok(html.includes("AI-generated voice. Sample data."));
  assert.ok(html.includes("desk-walkthrough-poster.webp") && html.includes('data-src="/media/video/desk-walkthrough.webm"'));
  assert.ok(html.includes('data-video-play'));
  assert.equal((html.match(/data-stamp3d /g) ?? []).length, 1);
  assert.ok(html.includes("/media/stamp-3d.webp") && html.includes("Press the stamp"));
  assert.equal((html.match(/data-photo-band/g) ?? []).length, 0);
  assert.equal(html.includes("hero-stage-photo"), false);
});

test("screens placed: product per verb, packages per tier, trust draft, 404 photo", () => {
  const product = renderProduct();
  for (const kind of ["inbox", "certificate", "draft", "activity"]) {
    assert.ok(product.includes(`/media/screens/${kind}-card.webp`), `product missing ${kind}`);
  }
  const packages = renderPackages();
  for (const kind of ["certificate", "inbox", "memory"]) {
    assert.ok(packages.includes(`/media/screens/${kind}-card.webp`), `packages missing ${kind}`);
  }
  const trust = renderTrust();
  assert.ok(trust.includes("/media/screens/draft-card.webp") && trust.includes("Approve button"));
  assert.equal((trust.match(/data-stamp3d /g) ?? []).length, 1);
  // Part 3: stock photos removed; trust and 404 use the studio backdrop instead.
  assert.equal(trust.includes("/media/photos/"), false);
  const notFound = renderNotFound();
  assert.equal(notFound.includes("/media/photos/"), false);
});

test("photos: Part 3 audit removed all stock photos and bands; credits document the removal", () => {
  const credits = fs.readFileSync(path.join(root, "docs/credits.md"), "utf8");
  assert.ok(credits.includes("removed"), "credits.md must document the photo removal");
  assert.equal(fs.existsSync(path.join(root, "public/media/photos")), false, "photo files must be removed");
  for (const render of [renderHome, renderProduct, renderPackages, renderTrust, renderAbout, renderFaq, renderNotFound]) {
    assert.equal(render().includes("photo-band"), false, "no photo bands may remain");
  }
});

test("video: Part 3 cut with voice-over, sizes within budget, captions present", () => {
  const limits: Record<string, number> = {
    "desk-walkthrough-1080.mp4": 6,
    "desk-walkthrough-720.mp4": 3.5,
    "desk-walkthrough.webm": 6,
  };
  for (const [name, mb] of Object.entries(limits)) {
    const file = path.join(root, "public/media/video", name);
    assert.ok(fs.existsSync(file), `missing ${file}`);
    assert.ok(fs.statSync(file).size <= mb * 1024 * 1024, `${name} is over ${mb} MB`);
  }
  assert.ok(fs.existsSync(path.join(root, "public/media/video/desk-walkthrough-poster.webp")));
  assert.ok(fs.existsSync(path.join(root, "public/media/video/desk-walkthrough.vtt")));
  const credits = fs.readFileSync(path.join(root, "docs/credits.md"), "utf8");
  assert.ok(credits.includes("Kokoro"), "credits must record the voice model");
});

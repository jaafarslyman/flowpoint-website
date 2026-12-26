# Progress — PART 1 OF 2: Fix everything and raise the design

Track each numbered item from the brief. Tick when done. Commit often.

## Setup
- [x] docs/PROGRESS.md exists with every numbered item as a checkbox

## Design direction
- [x] 1. Bigger, simpler layouts: type scale (1.25), 8px grid, 96px desktop / 64px mobile section padding, 18px body. Remove decorative hairlines, numbered labels, tiny mono captions. Mono for data only.
- [x] 2. Depth: soft layered shadows, paper cards 16px radius, paper-grain texture on bone sections (CSS, under 6KB), alternating bone and ink sections.
- [x] 3. Every section has a visual. Max 2 sentences of copy beside each visual.
- [x] 4. One primary action per screen. Primary button: ink, 56px tall mobile, 16px radius. Secondary: outline. Max 2 buttons in view.
- [x] 5. Motion with GSAP: gentle scroll reveal (16px + fade), pinned "How it works" scroll-story on desktop (stacked on mobile), prefers-reduced-motion respected.

## Fixes
- [x] 6. Delete /kit/ and /colophon/ from production, sitemap and footer. Move public/design.md to docs/. Remove design.md and design brief links. Clean llms.txt.
- [x] 7. /about/ founder sentence replaced. /contact/ reply-time token removed. Remaining {{...}} tokens listed; only legal ones on /privacy/ and /terms/ remain.
- [x] 8. Header: mobile menu visible Close, focus trap, Esc closes, links close it, primary "Book a call" at bottom. Remove squiggle after desktop wordmark. Logo mark 28px, centered, 10px gap. Search input: 1px soft border, strong outline only on :focus-visible.
- [x] 9. Sticky mobile "Book a call" bar not rendered on /book/ and /workload-check/.
- [x] 10. Footer columns: Site, Company, Legal; no Colophon.
- [x] 11. Booking widget: 16px inner padding for Continue, slot text ink, selected slot ink/bone, mobile stepper above Continue on one line, visitor browser timezone with America/New_York fallback, desktop /book calendar left + "What happens on the call" right, slow calendar banner at 8s and hides on success.
- [x] 12. /workload-check: new lede copy, compact mobile hero (progress and question above fold at 390x844), numbers unchanged, result note + primary Book a call, hours main when estimate < $150, neutral note when receipt email fails.
- [x] 13. Home hero desktop: headline 5/12 (h1 about 60px), visual 7/12, lanes >= 190px, card text 14-15px, no one-word lines, cards move between lanes (same element), rest/reduced motion one card per lane, "Scripted demo" divider spans panel.
- [x] 14. /product/: Reads/Chases/Drafts/Routes/Approved strip under hero; CTA band after "What it does" and after "4:45 p.m."; 16px heading-to-paragraph, 64px between sections; "What it does" 2-column grid of four cards on desktop.
- [x] 15. PNG OG images (1200x630) for home, product, packages, trust, workload-check, book, about, contact; og:image and twitter:image point at them.

## Performance and accessibility budget
- [ ] 16. Mobile Lighthouse: Performance 90+, Accessibility 95+, Best Practices 95+, SEO 95+; LCP < 2.5s on 4G; CLS < 0.1. Contrast 4.5:1, tap targets 44px, visible focus. Scores printed in the report (or say which budget could not be met and why).
  - Implemented: 18px body, 56px mobile buttons, 44px tap targets, visible :focus-visible, lazy calendar, no trackers. Not measured: this VM has no Chrome/Chromium, so Lighthouse could not run here.
- [x] 17. Run tests and build, deploy to the same URL, update docs/PROGRESS.md, report file by file.
  - Done 2026-12-26. Build, typecheck, 78 tests and placeholder check pass. Deployed to https://flowpoint-ai-34xv5f.freebuff.site (published, verified with live curl checks).

## Report
- [ ] 17. Run tests and build, deploy to the same URL, update docs/PROGRESS.md, report file by file.

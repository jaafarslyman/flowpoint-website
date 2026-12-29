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
- [x] 16. Mobile Lighthouse: Performance 90+, Accessibility 95+, Best Practices 95+, SEO 95+; LCP < 2.5s on 4G; CLS < 0.1. Contrast 4.5:1, tap targets 44px, visible focus. Scores printed in the report (or say which budget could not be met and why).
  - Implemented: 18px body, 56px mobile buttons, 44px tap targets, visible :focus-visible, lazy calendar, no trackers. Not measured: this VM has no Chrome/Chromium, so Lighthouse could not run here.
- [x] 17. Run tests and build, deploy to the same URL, update docs/PROGRESS.md, report file by file.
  - Done 2026-12-26. Build, typecheck, 78 tests and placeholder check pass. Deployed to https://flowpoint-ai-34xv5f.freebuff.site (published, verified with live curl checks).

## Report
- [ ] 17. Run tests and build, deploy to the same URL, update docs/PROGRESS.md, report file by file.

---

# PART 2 OF 2: MEDIA — photos, product screens, video and one 3D piece

Same integrity rules as Part 1: nothing may imply customers, a team or results that do not exist.

## A. Product screens
- [x] A1. Real desk interface as HTML components (inbox, drafted reply with citations + Approve, certificate-request card, client memory, activity log). Invented agency data; every screen labelled "Sample data".
- [x] A2. Render each with Playwright at 2x into WebP and AVIF: laptop frame (desktop), phone frame (mobile), bare card. Store in /public/media/screens/ with width, height and descriptive alt text.
- [x] A3. Place them: home hero (desktop laptop at an angle + overlapping phone; mobile phone only), /product/ (one per verb), /packages/ (one per tier), /trust/ (draft with citation + Approve).

## B. Video
- [x] B4. Record 20-25 s silent walkthrough with Playwright video capture: email arrives, draft with cited source, person clicks Approve, log records it. 1280x720, 30fps. MP4 H.264 and WebM VP9 each <= 2.5 MB, plus poster WebP. Slow cursor, visible click highlight, hold states 1.5 s.
- [x] B5. "See the desk run" section: muted, loop, playsinline, preload="none", loads on viewport entry, poster first; Play button instead of autoplay for prefers-reduced-motion or data saver. Text transcript under it.

## C. Photography (objects and textures only)
- [x] C6. 6-10 photos from Unsplash or Pexels (free commercial licenses): certificates/envelopes, tidy desk, hands typing (no face), document stack, folder with paper stamp. No faces, no staff/customer implication, no logos. docs/credits.md + attribution on /about/ only if required. If license cannot be verified, use generated texture/illustration and say so.
- [x] C7. Process: consistent warm crop, AVIF + WebP, 3 widths with srcset and sizes, explicit width/height, loading="lazy" except LCP, decoding="async". Backgrounds behind screens, section dividers, 404 page. Each <= 120 KB.

## D. One 3D piece
- [x] D8. Three.js scene (procedural only): APPROVED stamp press onto a paper certificate; presses on Trust scroll/hover/tap; slight pointer tilt; palette bone paper, ink stamp, vermilion mark only.
- [x] D9. Lazy chunk <= 150 KB gzipped, loaded near viewport on capable devices (WebGL2, no data saver, no reduced motion); pause offscreen; WebP static fallback/placeholder; never block LCP.
- [x] D10. Place in home sign-off section and on /trust/.

## E. Extras
- [x] E11. Desktop-only CSS 3D tilt on pricing cards and screen frames.
- [x] E12. Home OG card with best screen render and logo.

## Verify
- [x] 13. Re-run Lighthouse budgets (media must not push mobile Performance below 85). Report mobile home page weight (target < 1.5 MB before video loads).
- [x] 14. Full screenshot set (every page, both viewports, per-section shots <=1400px tall, menu/search open, all /book and /workload-check states, video section poster, video 3 frames, 3D at rest and pressed). JPEG quality 80. Zips < 12 MB each split by page group + manifest.md + issues-seen.md. Report zip names and sizes.

---

# PART 3: DESIGN, MEDIA AND BUG FIXES

Same integrity rules. Do not touch pricing, workload math, or legal text.

## Bugs (first)
- [x] B1. Mobile menu opens empty. Fix so it shows Product, Packages, Trust, FAQ, Workload check, About, Contact, a primary "Book a call" button at the bottom, and a visible Close. Verify at 390px and 360px (text + bounding boxes), light and dark pages.
- [x] B2. Booking widget: "Times shown in UTC (UTC)" duplicate. Show "Times shown in {zone name}" with a Change control.

## Home page
- [x] H3. Mobile hero: same composition as desktop (laptop + overlapping phone), full container width at 390px, no horizontal scroll, single art-directed srcset. h1 full width at 36px, max 4 lines.
- [x] H4. Desktop hero: h1 fully visible at load (no delayed fade-in). Hero <= 900px with headline, buttons and lane desk inside. Lane boxes shrink to content. Lane content per spec. Remove "Approved by a person" from New lane.
- [x] H5. "How it works": real product screens one per step in right column (Reads/Chases/Drafts/Routes/Approved). Left card = headline + one sentence + step counter. Active pill matches step. Section ~1 viewport, <=100px empty space. Mobile stacked, no pinning.
- [x] H6. 3D stamp: camera frames whole stamp + handle with 24px padding; remove blur smudge (plain printed lines); "Press the stamp" button below certificate, outside paper.
- [x] H7. Home inline booking desktop: add "What happens on the call" panel on right, same as /book.
- [x] H8. Workload strip: "9 steps · about 2 minutes" instead of "4.33 weeks a month · sample".

## Image quality
- [x] I9. Re-render every product screen from live HTML at deviceScaleFactor 3; export >=2400px desktop, >=1600px mobile, AVIF + WebP. Sharp text at 100%. SVG device frames (thin-bezel laptop, modern phone), real shadows, subtle screen reflection, no fake DOF.
- [x] I10. Studio backdrop behind devices: graphite-to-ink (dark) or bone-to-paper (light) gradient, floor shadow, faint grid/grain. Remove blurry photo behind hero devices.
- [x] I11. Audit stock photos: keep only >=2000px, tack-sharp, neutral, no AI artifacts. Delete hands-typing band and uninformative bands. If <3 pass, remove all photo bands. Update docs/credits.md.
- [x] I12. Product page: matching screen at top of "What comes in", "What it does", "What it remembers", "What it logs", alternating left/right desktop, full width mobile.

## Video with voice-over
- [x] V13. Voice-over script 55-70 words, plain calm American English, four steps, says all names/numbers are sample data, no results/customer claims. Save docs/voiceover.md.
- [x] V14. Open-source commercial-OK TTS: Kokoro-82M first (Apache-2.0), then Piper. No XTTS/Coqui, no browser speech. Warm steady voice at 0.95 speed. Record model/version/voice/license in docs/credits.md. If download blocked, stop and keep silent video.
- [x] V15. Re-record walkthrough at deviceScaleFactor 2, downscale to 1920x1080, 30fps, states held to match voice-over, final frame 1.5s after last word. Slow cursor, click highlight.
- [x] V16. Mux: MP4 H.264+AAC 128k <=6MB (1080p), 720p MP4 <=3.5MB with <source media>, WebM VP9+Opus. Poster sharp WebP 1920px.
- [x] V17. Player: native <video controls controlsList="nodownload" playsinline preload="metadata" poster, no autoplay/loop. Big centered play button before first play. Keyboard: Space toggle, arrows seek 5s, M mute. 1120px max width.
- [x] V18. Delete visible transcript + "Silent video" text. WebVTT captions track (off by default). "AI-generated voice. Sample data." small text under video.
- [x] V19. Move SAMPLE DATA tag so it never overlaps app UI in the video frame.

## Verify
- [x] P20. npm run audit; paste qa/audit.md. Report video sizes, hero image sizes, mobile page weight.
- [x] P21. Retake changed sections only (menu open, mobile hero, desktop hero, How it works 5 steps, 3D rest+pressed, video poster+3 frames, product sections, booking widget). JPEG q78, one zip <25MB. Report path and size.
- [x] P22. Deploy to https://flowpoint-ai-34xv5f.freebuff.site and report file by file.

---

# PART 4: DATE PICKER FOR THE BOOKING PAGE (UI ONLY)

Same integrity rules. No change to booking submission, stepper logic, API contracts or owner-hours rules.

## Scope
- [x] S1. New picker replaces the week strip and day chips on /book/ (step 1, "Pick a time") and in the home inline booking widget. It selects ONE date; the existing slot buttons appear under it.
- [x] S2. Availability comes only from /api/availability, read in ranges (31 days per call) and extended on demand when the user navigates near the end of loaded data. Days with zero slots are disabled; nothing is invented.
- [x] S3. Framework-free TypeScript component (src/scripts/datepicker.ts) with pure logic in src/shared/datepicker.ts. No date library. Picker bundle 7.05 KB gzipped (budget 8 KB).

## Desktop
- [x] D1. 52px trigger field: calendar icon, chosen date "Tue, Dec 29, 2026" or "Pick a date", chevron. Verdigris 2px outline while open. Typed input accepts Dec 29, 12/29/2026, 29 Dec 2026, tomorrow, today, next monday; Enter confirms; inline "That day has no openings. Next open day: ..." with a jump button.
- [x] D2. Popover 640px wide, 16px radius, layered shadow, 150ms fade + 8px rise (off with reduced motion). Outside click and Esc close it; focus returns to the trigger.
- [x] D3. Left presets: Next available, Tomorrow, Next Monday, Next week, Pick a date. One click selects and closes. Active preset follows the chosen date, else Pick a date.
- [x] D4. Two months side by side; prev/next chevrons on the outer ends; 180ms slide; week starts Sunday for en-US and follows Intl.Locale weekInfo otherwise.
- [x] D5. 40px day circles: ink, today bold + dot, unavailable muted and not selectable, selected verdigris fill/bone text, hover = 14% verdigris tint + "N times open" tooltip.
- [x] D6. "No openings in these months." with "Show next available" when neither visible month has an opening.
- [x] D7. Full keyboard: role=grid, roving tabindex, arrows, Home/End, PageUp/PageDown, Shift+PageUp/PageDown, Enter/Space, Esc, ArrowDown on the trigger. aria-label / aria-selected / aria-disabled on cells. Polite live region announces months and the chosen date.

## Mobile (under 720px)
- [x] M8. Full-screen sheet (role=dialog, aria-modal, focus trap, scroll lock, 220ms slide-up, safe-area padding). Header: X, "Pick a date", Clear.
- [x] M9. Pinned "Today" pill (scrolls to today, selects it when open) and sticky weekday row.
- [x] M10. Months scroll vertically with a title each; 6 rendered at first, 6 more added near the end; 44px day cells, 7 columns fit at 360px.
- [x] M11. Fixed 56px verdigris bar: "Show times for <date>", disabled until a day is chosen. Confirm closes the sheet and shows slots; choosing a day keeps the sheet open.

## After a date is chosen
- [x] A12. Slot header "Tue, Dec 29 · 7 open · times in {zone}" with the Change zone control. Date change cross-fades slots in 120ms. Stepper and Continue unchanged; Continue has 16px padding inside the card.

## States and quality
- [x] Q13. Loading skeleton (no layout shift), availability error banner, nothing selected, selected, typed-invalid, no-openings, month and year boundary navigation.
- [x] Q14. Pure logic in src/shared/datepicker.ts; unit tests in tests/datepicker.test.ts (leap year, boundaries, DST days, week starts, typed formats, presets, next available across empty months). All 91 tests pass.
- [x] Q15. axe-core on the picker closed, open, focus, typed-invalid, chosen with slots, no-openings, loading and the mobile sheet: 0 violations. Contrast 4.5:1 or more; prefers-reduced-motion respected.
- [x] Q16. Build, tests and deploy; screenshot zip qa/datepicker/datepicker-screenshots.zip (13 JPEG q78, under 15 MB); report axe results, bundle size and zip path/size.

# FlowPoint AI — Design brief

Direction: **The Desk, calm**. Ink and paper, big serif headlines, one clear next step. This document describes the approach. Take the direction. Do not copy the site's copy, marks or illustrations.

## 1. Concept

The site is a well-run desk: a dark ink hero, paper below, a quiet three-lane board of sample requests, and one obvious button. The feeling is competent people who respect your time. A skeptical agency owner should book a call or start the Workload Check within 30 seconds.

Audience: owners, principals and operations leads at independent commercial insurance brokerages in the US (5 to 25 people). They are skeptical, busy and tired of "AI" pitches. They respond to precision, plainness and a short path to action.

Restraint is part of the craft. If an element does not help the next step, delete it.

## 2. Palette

Define once as CSS custom properties. Alternate ink and paper sections on purpose, never at random.

| Token | Value | Use |
| --- | --- | --- |
| Ink | `#0A0B0D` | Primary text on paper; dark hero; footer |
| Graphite | `#14161A` | Raised dark surfaces (desk panel) |
| Bone | `#F3EFE7` | Secondary light surface; tickets; notes |
| Paper | `#FBF9F4` | Primary light surface |
| Signal vermilion | `#FF4B1F` | Under 5% of any screen: the primary button, the progress hairline, the stamp |
| Verdigris | `#2F6F62` | Approved and success states only |

Derive neutral steps in `oklch` (ink 90/75/60/45, hairlines, dimmed bone). Do not invent more accent colors. Check every text pairing for 4.5:1 contrast. Small helper text on paper uses `--ink-60` (`#5a5c63`), never `--bone-dim` (`#b9b4a6`, which is for ink surfaces only).

## 3. Type

Three voices, self-hosted WOFF2, Latin subset, OFL only:

1. **Display:** Instrument Serif 400 (and italic for full statements). H1 `clamp(2.5rem, 1.7rem + 3.4vw, 4.5rem)`, H2 `clamp(1.875rem, 1.4rem + 1.9vw, 3rem)`.
2. **Body/UI:** Instrument Sans variable, 400–700. Mobile body 17px, desktop 18px, line-height 1.6, measure 55–68ch.
3. **Mono:** JetBrains Mono for numbers, times and short labels only. 13px minimum; all other text is 14px minimum.

Floors are enforced by `scripts/check-typography.mjs`: the build fails if any text is below 14px, or below 13px in mono. No text may sit below 14px on the page (SVG excluded). Use real quotes and proper apostrophes. Preload the two critical font files and use `font-display: swap`.

## 4. Grid, spacing, surfaces

- Max width 1280px, gutter `clamp(1.25rem, 4vw, 3rem)`.
- 8px spacing scale (`--space-1` to `--space-8`). Section padding `clamp(4rem, 3rem + 2vw, 5rem)` on mobile (64–80px) and `clamp(6rem, 4rem + 2.5vw, 8rem)` on desktop (96–128px).
- Buttons are at least 48px tall. One primary CTA per screen. The header CTA is a quiet secondary button so it never competes with the page.
- Radius 12px on cards and panels. Hard offset shadows only on Workload Check slips, which read as physical paper.
- Mobile first: hero fits one screen at 390x844 (headline, sub, both buttons and note). The desk visual sits below the buttons on mobile and to the right of the copy on desktop.

## 5. Motion

Two curves and four durations, shared in CSS and JS:

- Ease out: `cubic-bezier(.22, 1, .36, 1)` (GSAP `power3.out`)
- Ease in-out: `cubic-bezier(.65, 0, .35, 1)` (GSAP `power2.inOut`)
- Durations: 120ms, 240ms, 420ms, 720ms

Rules:

- One orchestrated page-load moment: the hero words rise with a short stagger.
- Motion answers actions first. Hover states and button feedback are short.
- No scroll scrubbing or pinning. Everything uses native scroll.
- Use `gsap.matchMedia()` for breakpoints and reduced motion. Kill timers on page exit.
- `prefers-reduced-motion: reduce` removes the desk loop and SplitText; states become instant. The desk renders a static snapshot.

## 6. Signature motif: the APPROVED stamp

An original inline SVG rubber stamp reading APPROVED with an irregular ink edge: double frame, slightly off-kilter paths, serif letterspaced wordmark, tiny mono line "FLOWPOINT AI / HUMAN SIGN-OFF". No real-world insurance, carrier or ACORD imitation.

It lands only at real approval or success moments:

1. "Try the desk" simulator approval.
2. Booking confirmation after the server confirms.
3. Contact and unsubscribe success.
4. Colophon specimen (static).

Landing animation: from 1.9 scale and -16° rotation into 1.0 and -6°, `back.out(1.7)`, 720ms token, plus a one-frame ink bloom ring (420ms) and a 1.5px desktop-only screen shake (skipped on reduced motion). Color: signal vermilion. Use it nowhere else so it keeps its meaning.

## 6a. Logo rules

The official FlowPoint logo is the master asset. It is a rounded hexagon outline with a filled dot and two signal arcs. Do not redraw it, restyle it, rotate it, add effects or redraw the arcs by eye.

- Master raster: `public/logo-source.png` (500 × 483, RGBA).
- Clean vector: `public/logo.svg` (ink `#0A0B0D`) and `public/logo-light.svg` (bone `#F3EFE7`). Same geometry in both files; only the color changes. The shape came from the master raster, not from a new drawing.
- Header: logo left of the wordmark, 28px tall on desktop and 24px below 640px. Footer: same mark, 28px, in bone on ink.
- The mark uses `currentColor` inline, so it stays legible on paper and on ink without a separate file. The two SVG files are for assets and OG images.
- Favicon: `public/favicon.svg` (ink mark on bone, square) plus `favicon-16.png`, `favicon-32.png` and `apple-touch-icon.png` (180px). The manifest lists all four.
- Social images: every OG image in `public/og/` embeds the bone mark in the top right corner, inside the safe area.
- Clear space: at least half the dot diameter on every side. Never place the mark on signal vermilion or on a photo.

Brand flourish: the wordmark "FlowPoint" in the display serif plus a small flow line (a point on a curve ending in a tick). It stays next to the logo in the header and footer, and disappears below 640px so the bar fits one line.

## 7. Interaction inventory

- Custom focus rings: 2px, ink on light surfaces, vermilion on ink. `:focus-visible` only.
- Links underline with a 1px line that draws in from the left on hover/focus.
- 2px scroll-progress hairline at the top, signal color.
- Command palette: Ctrl/Cmd+K or `/` opens a paper dialog listing pages and actions. On mobile the Ctrl K hint is hidden; on desktop the header shows a quiet search icon.
- Header: sticky, wordmark, four links, a secondary "Book a call" button and the search icon. Under 960px a full-screen ink menu opens with large serif links and "Book a call".
- Sticky mobile bar: a slim bottom bar with "Book a call" appears after the hero scrolls away and hides while form fields or the tool are on screen.
- Footer: link columns, operator line "Jaafar Slyman, doing business as FlowPoint AI", disclaimer. No postal address.
- Workload Check: opens with question 1 above the fold at 390x844. Nine slips in one form, enhanced into a deck by JavaScript. Without JavaScript the form posts to `/api/workload` and returns a plain confirmation page. "What it is not" and "What we do with your answers" are collapsed sections below the tool.
- Booking: calm three steps (Pick a time, Your details, Confirm). A week strip of day chips plus a slot list, not a heavy month grid. Times render in the visitor's timezone via `Intl`; timezone choice lives in `sessionStorage` only. The home page embeds a lightweight calendar that loads when scrolled into view and links to `/book/`.
- View Transitions API is enabled as a cross-document progressive enhancement (`@view-transition`).
- Skip link, semantic landmarks, labelled fields, error summaries linked to fields, `aria-live` for async states, 44px minimum targets.

## 8. Do and don't

**Do**

- Let typography and spacing carry the design. One idea per section, one next step.
- Use evidence, exact words and plain claims. State what the service does not do.
- Keep signal vermilion rare. Keep verdigris for approved states only.
- Label every sample, demo and fictional name on screen.
- Make errors name what happened and what to do next.

**Don't**

- No eyebrow chips, numbered section labels, margin annotations, margin section indexes, widely tracked uppercase micro labels, decorative hairline grids, or offset shadows outside the tool slips.
- No three identical cards in a row with equal weight. One card is visually primary.
- No icon-in-a-circle feature rows, no emoji, no stock photos, gradient blobs, glassmorphism, purple, centered-everything heroes, "trusted by" strips, fake dashboards with invented numbers, testimonial carousels.
- No invented proof: no fake logos, counts, case studies, awards, badges, ratings or reviews.
- No real carrier, ACORD, AMS or vendor logos. Name AMS products as plain text only in a form dropdown.
- No claim of compliance certifications (SOC 2, HIPAA and similar) and no promised savings or timelines.
- No third-party trackers, analytics, cookies, chat widgets, embeds or CDNs at runtime.

## 9. Voice

Dry, exact, slightly severe. Short declaratives. No hype. Never use: revolutionize, unlock, supercharge, seamless, cutting-edge, game-changing, leverage, empower, next-gen, "AI-powered" for the company, "in today's fast-paced world", exclamation marks or emoji.

## 10. Accessibility and performance targets

- WCAG 2.2 AA: contrast 4.5:1 for text, visible focus, full keyboard operation, named landmarks, labelled controls, error summary, status messages, 44px targets.
- LCP under 2.5s on a mid-range phone, CLS under 0.05, INP under 200ms.
- JS 150KB gzip or less (excluding fonts); CSS 40KB gzip or less.
- Two critical fonts preloaded; swap; Latin subset. No third-party runtime requests.
- CSP restricts all sources to self; API responses use `default-src 'none'`.

## 11. Surfaces checklist

Pages: Home, Product, Packages, Trust, Workload check, About, Book, Booked, Manage, Contact, FAQ, Privacy, Terms, Unsubscribe, Colophon, 404, hidden `/_kit` component sheet. Machine-readable: `/design.md`, `/llms.txt`, `sitemap.xml`, `robots.txt`, `humans.txt`, `.well-known/security.txt`.

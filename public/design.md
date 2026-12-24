# FlowPoint AI — Design brief

Direction: **The Desk** (ink and vellum). This document describes the approach. Take the direction. Do not copy the site's copy, marks or illustrations.

## 1. Concept

The site is a well-run desk at the end of a long day: ink, paper, a rubber stamp, a clock. The feeling is competent people who respect your time. Editorial, exact, calm, a little severe.

Audience: owners, principals and operations leads at independent commercial insurance brokerages in the US (5 to 25 people). They are skeptical, busy and tired of "AI" pitches. They respond to precision, plainness and evidence of competence.

Restraint is part of the craft. If an element looks like a template, delete it and start again.

## 2. Palette

Define once as CSS custom properties. Alternate dark and light sections on purpose, never at random.

| Token | Value | Use |
| --- | --- | --- |
| Ink | `#0A0B0D` | Primary text on paper; dark panels; footer |
| Graphite | `#14161A` | Raised dark surfaces (desk panel) |
| Bone | `#F3EFE7` | Secondary light surface; tickets; notes |
| Paper | `#FBF9F4` | Primary light surface |
| Signal vermilion | `#FF4B1F` | Under 5% of any screen: the stamp, key CTA hover, one-line emphasis on ink |
| Verdigris | `#2F6F62` | Approved and success states only |

Derive neutral steps with `oklch` (ink 90/75/60/45, hairlines, dimmed bone). Do not invent more accent colors. Check every text pairing for 4.5:1 contrast. On paper, large emphasis may use vermilion; normal text on paper uses ink. On ink, vermilion has about 5.9:1.

## 3. Type

Three voices, self-hosted WOFF2, Latin subset, OFL only:

1. **Display:** Instrument Serif 400 (and italic for full statements, not single-word accents). Tight leading (0.93–1.0), slight negative tracking. Never Inter, Roboto, Arial, Fraunces or Space Grotesk.
2. **Body/UI:** Instrument Sans variable, 400–700. 16–17px base, 1.6 line-height, 62–68ch measure.
3. **Mono:** JetBrains Mono variable for timestamps, labels, margin notes and numbers. Tabular numerals for times and money.

Fluid scale with `clamp()`: display roughly 3.2rem to 7.5rem; H2 2.1rem to 4.3rem; H3 1.5rem to 2.2rem. Use real quotes and proper apostrophes. Preload the two critical font files and use `font-display: swap`.

## 4. Grid, spacing, surfaces

- 12-column editorial grid, max width 1360px, gutter `clamp(1.15rem, 4vw, 3.5rem)`.
- Hairline rules (`1px` at roughly 13% ink) divide content; sections use top-border rules rather than cards.
- Generous vertical rhythm: section padding `clamp(4.25rem, 8.5vw, 8rem)`.
- Numbered section annotations in mono sit in the left margin. Numbers only where content is a sequence.
- Big type may break the grid once or twice with intent. Asymmetry is welcome: copy in 5 columns, visual in 6; pull lines pushed to the right.
- Paper grain: static inline SVG `feTurbulence` at 3.5% opacity, fixed, pointer-events none. Disabled for `prefers-reduced-motion` and `update: slow`.
- Radius: 0. No soft drop shadows. Hard offset shadows only on paper slips (ticket, dialog, palette) to read as a physical desk object.

Mobile first: design at 360px, then 768, 1280, 1920. The pinned story becomes a vertical list. The 7-day week strip stays seven narrow columns.

## 5. Motion

Two curves and four durations, shared in CSS and JS:

- Ease out: `cubic-bezier(.22, 1, .36, 1)` (GSAP `power3.out`)
- Ease in-out: `cubic-bezier(.65, 0, .35, 1)` (GSAP `power2.inOut`)
- Durations: 120ms, 240ms, 420ms, 720ms

Rules:

- One orchestrated page-load moment: the wordmark flow line draws and settles once; hero words rise with a short stagger.
- Motion answers actions first. Hover states, underlines that draw, buttons that lift up to 5px toward a fine pointer.
- Scroll scrubbing is allowed only in the pinned 4:45 p.m. story. Everything else uses native scroll.
- Use `gsap.matchMedia()` for breakpoints and reduced motion. Kill and revert ScrollTriggers on page exit.
- `prefers-reduced-motion: reduce` removes scrubbing, parallax, magnetic movement and stamp impact. States become instant. The live desk renders a static snapshot.
- Animate transforms and opacity. Do not animate layout properties on scrolling layers.

## 6. Signature motif: the APPROVED stamp

An original inline SVG rubber stamp reading APPROVED with an irregular ink edge: double frame, slightly off-kilter paths, serif letterspaced wordmark, tiny mono line "FLOWPOINT AI / HUMAN SIGN-OFF". No real-world insurance, carrier or ACORD imitation.

It lands only at human-approval moments:

1. Home pinned story, beat five.
2. "Try the desk" simulator approval.
3. Booking confirmation after the server confirms.
4. Contact and unsubscribe success.
5. Colophon specimen (static).

Landing animation: from 1.9 scale and -16° rotation into 1.0 and -6°, `back.out(1.7)`, 720ms token, plus a one-frame ink bloom ring (420ms) and a 1.5px desktop-only screen shake (skipped on reduced motion). Color: signal vermilion. Use it nowhere else so it keeps its meaning.

Brand mark: wordmark "FlowPoint" in the display serif plus a small flow line: a single point on a curve ending in a tick. SVG favicon, apple-touch icon and monochrome use. Keep the mark quiet.

## 7. Interaction inventory

- Custom focus rings: 2px, ink on light surfaces, vermilion on ink. `:focus-visible` only.
- Links underline with a 1px line that draws in from the left on hover/focus.
- 2px scroll-progress hairline at the top, signal color.
- Section index in the right margin on wide screens only (≥1360px), tracking the active section; it flips to light text over ink sections.
- Command palette: Ctrl/Cmd+K or `/` opens a paper dialog listing pages and actions. Arrow keys move, Enter goes, Escape closes. Filtered listbox semantics.
- Header: wordmark, four links, "Measure your workload" text link, "Book a call" button. Under 960px a full-screen ink menu opens with large serif links.
- Footer: three link columns, legal entity line, disclaimer, and a desk clock: visitor local time plus owner-hours status dot computed from the owner's IANA timezone. Open uses verdigris; closed is neutral.
- Booking: calm three steps (Pick a time, Your details, Confirm). A week strip of day chips plus a slot list, not a heavy month grid. Times render in the visitor's timezone via `Intl`; timezone choice lives in `sessionStorage` only. Selecting a slot shows a paper ticket with a monospace time; Flip carries it into the next step; the stamp lands on the server's success response, never optimistically.
- View Transitions API is enabled as a cross-document progressive enhancement (`@view-transition`).
- Skip link, semantic landmarks, labelled fields, error summaries linked to fields, `aria-live` for async states, 44px minimum targets.

## 8. Do and don't

**Do**

- Let typography and spacing carry the design. One idea per section.
- Use evidence, exact words and plain claims. State what the service does not do.
- Keep signal vermilion rare. Keep verdigris for approved states only.
- Label every sample, demo and fictional name on screen.
- Make errors name what happened and what to do next.

**Don't**

- No three identical cards in a row, no icon-in-a-circle feature rows, no emoji.
- No stock photos, gradient blobs, glassmorphism, purple, centered-everything heroes, "trusted by" strips, fake dashboards with invented numbers, testimonial carousels.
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

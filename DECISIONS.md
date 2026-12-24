# Decisions

Every notable choice, and why.

## Stack and rendering

- **Static multi-page site with Vite.** Vite + TypeScript strict + hand-written CSS + GSAP, no framework. Each route is rendered to static HTML by `scripts/generate-pages.mjs` from `src/pages/*.ts` and `src/content/pages/*.ts`. This keeps copy in typed modules, gives full HTML without JavaScript, and still lets Vite process CSS/TS and provide a dev server with hot reload. Generated HTML files sit at the project root (gitignored) so Vite can treat them as standard multi-page entries; `npm run generate` runs before dev and build.
- **Node 24 native TypeScript for tooling.** Node 24 strips types natively, so the generator, placeholder checker, tests and the mock API import `.ts` modules directly without tsx or ts-node. This also avoids extra native dependencies (useful on Termux). Shared imports use explicit `.ts` extensions (`allowImportingTsExtensions`).
- **Vite fallback not triggered.** Vite installs and builds normally in this environment, so the esbuild-wasm fallback was not used. Termux notes are in README.
- **No React, Tailwind or UI kit** (required). Therefore the GSAP skills for React and other frameworks (`gsap-react`, `gsap-frameworks`) were read but have no application here. GSAP core, timeline, ScrollTrigger, SplitText and Flip are used.
- **3D skill not used for a scene.** The optional WebGL layer was skipped: a canvas animation would not add meaning to "The Desk" and would risk the JS and LCP budgets. The live desk is DOM + GSAP. 3d-web-experience guidance was reviewed and the "skip if in doubt" rule applied.
- **Design skills used as review guidance.** `frontend-design`, `design-taste-frontend`, `taste-copywriting`, `ui-ux-pro-max`, `impeccable` and the GSAP skills were read from disk. No scripts shipped inside the skills were executed. The `design-taste-frontend` skill has a frontmatter Stop hook that runs `scripts/gate.mjs`; it was not run and no hook was installed. Where skill defaults conflicted with the brief (for example its preference against mono eyebrows or serif display), the brief won, as the skill itself says to do.
- **Impeccable detector.** Both `npx impeccable detect src/` and `npx impeccable detect dist/` were run. The source scan reports only font flags (Instrument Serif and Instrument Sans are on its "overused" list; Arial appears only as a fallback in email HTML). The built-page scan reports roughly 200 flags, dominated by rules that directly conflict with the brief's required direction: cream/paper palette, tracked mono eyebrow, numbered section labels, italic serif display and hard offset shadows. Those were kept on purpose. Real issues found during the manual pass and fixed: a missing Continue control from step 1 to step 2, a visible focus outline on programmatically focused step headings, a duplicate sentence in the cancel dialog, and no way to cancel or move again after a successful reschedule. Remaining flags: micro-labels at 0.62–0.76rem are a deliberate mono-label style, and the bone-dim-on-paper contrast flag is a static-cascade false positive (bone-dim text is only used on ink surfaces). This is not a clean bill of health for every element; the detector's element rules ran on the built HTML.

## Design

- **Direction follows the brief exactly.** Ink, vellum, a stamp and a clock. Palette: Ink `#0A0B0D`, Graphite `#14161A`, Bone `#F3EFE7`, Paper `#FBF9F4`, Signal `#FF4B1F` (under 5%), Verdigris `#2F6F62` (success only). Neutral steps derived in `oklch`.
- **Typefaces:** Instrument Serif (display, with italic), Instrument Sans (body/UI), JetBrains Mono (labels, timestamps, numbers). All OFL 1.1, self-hosted WOFF2 Latin subsets in `public/fonts/`. Chosen as a distinctive high-contrast serif not on the brief's banned list, paired with a precise grotesk and mono. Licenses copied to `licenses/`.
- **Zero radius, hard offset shadows only on paper slips** (ticket, dialog, palette). No soft card shadows, no gradient blobs, no glassmorphism.
- **Paper grain** is a fixed inline SVG `feTurbulence` data URI at 3.5% opacity with multiply blend, disabled for reduced motion and `update: slow`.
- **Stamp is original inline SVG** (`<symbol id="stamp-mark">`), used via `<use>`. It lands only on approval/success moments. A hidden symbol definition avoids duplicate IDs.
- **CSP and inline JSON-LD.** `_headers` sets a strict self-only CSP. `script-src` includes `'unsafe-inline'` because static `_headers` cannot compute per-page hashes for the inline JSON-LD blocks (which differ per page). No inline executable JavaScript is used; Vite emits external module scripts. If you prefer hash-based CSP, move asset serving through the Worker or generate per-route `_headers` rules after the build. API responses use an even stricter `default-src 'none'` CSP and no CORS headers.
- **sitemap.xml** is generated from the route table so it cannot drift. `robots.txt` disallows `/api/`, noindex pages, `/_kit/` and `/__dev/`.
- **OG images** are static SVG sources in `design/og/` copied to `public/og/`. PNG export needs a rasterizer and is listed in TODO.md; social platforms need PNG/JPG before launch.
- **Hidden `/_kit/` page** shows components and states for review. It is noindex and not linked from navigation.

## Content and placeholders

- **All facts in `src/content/site.ts`** per the brief. Page copy in `src/content/pages/*.ts`. Legal documents in `src/content/pages/legal.ts`.
- **Unknown values are `{{PLACEHOLDER}}`.** In rendered HTML, placeholders inside text nodes are wrapped in `<mark class="placeholder">`. Script and style blocks (JSON-LD) are left untouched. `{{TOOL_URL}}` in the privacy policy is resolved from config to the actual URL, since that value is known.
- **Placeholder check** scans `src/`, `worker/` and `mock-api/` for `{{...}}`. Without `ALLOW_PLACEHOLDERS=1` it fails if any remain. With `ALLOW_PLACEHOLDERS=1` it passes only if every token is listed in `src/content/site.ts` and `TODO.md`; an unknown token still fails. The token count shown by generate differs by one from the configured count because the apostrophe in one token is HTML-escaped; not a content bug.
- **Legal entity placeholder** is kept as `Jaafar {{LAST_NAME}}, doing business as FlowPoint AI` with a top-of-file TODO, per the brief.

## Booking and backend

- **Owner timezone default `America/New_York`.** The brief leaves `{{OWNER_TIMEZONE}}` open. A real IANA zone was required for a working booking flow, so a common US Eastern default was chosen and recorded in TODO.md to confirm. The same for Mon–Fri, 10:00–16:00.
- **Slot grid is 45 minutes** (30-minute slot + 15-minute buffer) inside owner hours: 8 slots per working day, last at 15:15 owner time. This is the straightforward reading of "slot length 30, buffer 15".
- **Double booking:** partial unique index on confirmed `slot_start`, plus insert handling of the constraint error. No check-then-insert race. The mock API mirrors it with a synchronous check + push (no awaits between them).
- **Reschedule** is cancel old + insert new as a D1 batch (atomic). The new booking gets a new id and a new manage token. A collision rolls back and returns `slot_taken`; tests verify the old booking stays confirmed. Calendar clients receive a new invite (new UID); the old event UID is not cancelled by email, which matches the listed email set (reschedule confirmation with new invite).
- **Manage tokens:** only SHA-256 hashes are stored. For the hourly reminder to include a working manage link, the Worker derives the token deterministically as `HMAC(MANAGE_TOKEN_SECRET, "manage:" + bookingId)` and stores its hash. The raw token never sits in the database or logs. The mock API uses random tokens; its reminder link points to `/book/manage/` (local only, no cron).
- **Tokens are compared in constant time.** `validateToken` restricts format and length.
- **Rate limits** are fixed hourly windows stored in `rate_limits` keyed by `action:HMAC(ip, IP_HASH_SALT)` (truncated to 32 hex chars). Never raw IPs. Fail-closed: if the rate-limit write errors, the request is refused with 429.
- **Availability uses one range read** of confirmed bookings and at most one write per POST path. No per-slot queries. D1 row usage stays low.
- **API times:** availability and booking responses use UTC ISO strings; request inputs accept epoch seconds for `slot_start` (client sends epoch seconds). Mock API and Worker share the same shared modules for availability, validation, ICS and email templates.
- **Bot checks:** hidden `website` honeypot and `startedAt` minimum elapsed time (1.5s) plus a 24-hour maximum age. Bot submissions return a generic 400 `invalid_request`.
- **Unsubscribe** always returns `{ ok: true }` for a valid address, whether or not it existed. Invalid email format returns 400.
- **Contact form** has a consent line but no checkbox; the API stores name, email, optional agency, message.
- **CRM webhook** is optional; signature is hex HMAC-SHA256 of the exact JSON body in `X-FlowPoint-Signature`. Failures are swallowed.
- **Email templates** are plain text plus minimal HTML, no images or tracking pixels, with the postal address footer. ICS is attached as `flowpoint-call.ics` (REQUEST) or `flowpoint-call-cancel.ics` (CANCEL); mock emails are `.eml` files in `.data/outbox/`.
- **Emails skipped without `RESEND_API_KEY`** (Worker logs nothing sensitive and does not fail the booking).
- **Cron reminders** skip suppressed addresses but still mark them `reminder_sent = 1` to stay idempotent.
- **D1 schema** matches the required table names and columns exactly. Extra indexes: unique manage token hash, status/slot, reminders.

## Frontend behavior

- **Booking UX** is a calm three-step flow with a 7-day week strip and a slot list grouped by visitor-local day. The timezone selector uses `Intl.supportedValuesOf("timeZone")` when available, with a fallback list. Timezone is stored in `sessionStorage` only. The selected slot appears as a paper ticket; GSAP Flip moves that same ticket node into step 2 and step 3 rather than animating a clone. Final confirmation waits for the server (no optimistic UI).
- **Confirmation page** reads `?token=` (or `#token=`), fetches the public booking, and builds the `.ics` download client-side with the shared ICS builder. The confirmation email also attaches an invite.
- **Manage page** uses a custom accessible dialog instead of `window.confirm`. Reschedule picker lists the nearest 10 open days; after a move the browser URL token is replaced with the new token via `history.replaceState` so refresh keeps working.
- **Slot just taken** shows the exact copy, refreshes availability, selects the nearest open day and focuses the first slot.
- **Home live desk** is a looping GSAP timeline of fictional sample items; it is pauseable and renders a static snapshot for reduced motion.
- **Pinned story** uses `gsap.matchMedia("(min-width: 900px) and (prefers-reduced-motion: no-preference)")` with pin + scrub on `.story-wrap`, and leaves the beats as a plain vertical list everywhere else. The stamp lands at beat five. MatchMedia cleanup removes the enhanced class and inline styles.
- **Simulator** is data-driven from `src/content/pages/home.ts` passed via a `data-presets` attribute (no inline JSON script). Missing-information preset simulates a reply after 1.9s, or instantly under reduced motion. Tabs use roving tabindex and arrow keys.
- **Mini calculator** computes locally only; no values are stored or sent.
- **Command palette** is built in `main.ts` from a static list. Ctrl/Cmd+K or `/` opens it. `/` is ignored while typing in a field.
- **Desk clock** uses owner timezone/working hours from data attributes; minutes-level open/closed state updates every 15 seconds.
- **Focus rings** are ink on light surfaces and signal vermilion on ink via a `--focus` custom property.
- **View Transitions** uses cross-document `@view-transition { navigation: auto; }` only; no custom JS interception.
- **ScrollTriggers** are killed on `pagehide`.

## Skills and prompt conflicts

- No scripts shipped inside skills were executed. The `design-taste-frontend` frontmatter hook was not installed or run.
- The brief's explicit font, eyebrow, stamp and section-number direction takes precedence over generic anti-pattern advice in the design skills.
- No third-party service beyond Cloudflare and Resend is used at runtime. No app integrations were added.

## Known gaps

- OG images and the apple-touch icon are SVG sources; PNG export is a TODO(owner).
- `{{D1_DATABASE_ID}}` in `wrangler.jsonc` must be replaced before deploying.
- The placeholder check blocks CI until placeholders are filled or `ALLOW_PLACEHOLDERS=1` is set as a repository variable.
- The mock API reminder uses a generic manage link (local only); the Worker reminder uses the derived token link.
- Lighthouse and real-device performance numbers were not measured in this environment; bundle sizes were measured and listed in the final report.
- Mobile and tablet layouts were not viewed in a browser this round (the cloud browser viewport was 1024px wide). Layouts are mobile-first CSS with breakpoints at 640/900/960px and a hamburger menu under 960px; review them on a phone before launch.
- POST requests through the cloud preview hostname are checked by the mock API with a `Sec-Fetch-Site: same-origin` fallback because the preview proxy rewrites the Host header. Normal local dev via localhost and the production Worker do not need this fallback.

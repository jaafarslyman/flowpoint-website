# FlowPoint AI website

The public website for FlowPoint AI: a static multi-page marketing site, a working online booking system, the Certificate Workload Check, a contact form, legal pages and machine-readable design documentation.

- Frontend: Vite + TypeScript (strict) + hand-written CSS + GSAP. No React, no Tailwind, no UI kit.
- Backend: Cloudflare Worker + D1 + Resend (transactional email) + one hourly Cron Trigger.
- Local backend: pure Node mock API (`mock-api/server.mjs`) with the same `/api` contract. Emails go to `.data/outbox/*.eml`.
- All facts and copy live in `src/content/`. All pages are rendered from `src/pages/` and `src/templates/` by `scripts/generate-pages.mjs`.

## Requirements

- Node.js 24 (recommended). Node 22.18+ also works because it runs `.ts` files natively for the generator and tests.
- npm.

### Termux (Android) notes

- `npm install` and `npm run dev` work on Termux with current Node. Vite uses esbuild, which has a Linux ARM64 package.
- If Vite or esbuild fails to install in your Termux environment, set `esbuild` binary off and use the fallback described in `DECISIONS.md`, or run the site from GitHub Codespaces / a computer. The mock API and tests are pure Node and need no native modules.
- `wrangler` and `workerd` do not run in Termux. Deploys happen in GitHub Actions, not locally.

## Quick start (local)

```bash
npm install
npm run dev
```

`npm run dev` generates the HTML pages, starts the mock API on `http://127.0.0.1:8787` and starts Vite on `http://localhost:5173`. Open the Vite URL.

- Booking, contact and unsubscribe call `/api/*`, which Vite proxies to the mock API.
- Emails are written to `.data/outbox/*.eml`. Open `http://127.0.0.1:8787/__dev/outbox` (or through the Vite proxy at `/__dev/outbox`) to read them.
- Data is stored in `.data/mock.json`. Delete `.data/` to reset.
- The mock API checks the same honeypot and minimum-time-to-submit rules as the Worker. A submission made less than 1.5 seconds after page load is rejected.
- Set `MOCK_API_PORT` if 8787 is busy (also change the Vite proxy target in `vite.config.ts`).

## Scripts

| Command | What it does |
| --- | --- |
| `npm run generate` | Render every route to static HTML at the project root (plus `404.html`, `404/index.html` and `public/sitemap.xml`). |
| `npm run dev` | Generate, then run mock API + Vite together. |
| `npm run build` | Generate, run the placeholder check, then `vite build` into `dist/`. Fails if placeholders remain unless `ALLOW_PLACEHOLDERS=1`. |
| `npm run preview` | Serve the built `dist/` locally. API calls need the Worker; use `npm run dev` for a full local test. |
| `npm run typecheck` | `tsc` for the site/tests and separately for the Worker. |
| `npm test` | Node test runner. Unit tests for shared logic plus an end-to-end mock API test. |
| `npm run check:placeholders` | Lists every `{{placeholder}}` in source content. Fails unless `ALLOW_PLACEHOLDERS=1`; also fails on unknown tokens or tokens missing from `TODO.md`. |
| `npm run check:typography` | Fails if any CSS font-size is below 14px (13px for mono). `build` runs it on `dist/`, `check` runs it on `src/styles`. |
| `npm run mock-api` | Start only the mock API. |

`ALLOW_PLACEHOLDERS=1 npm run build` is the way to build locally while placeholders are still open. Do not deploy with placeholders if you can avoid it.

## Project layout

```
src/
  content/site.ts          Facts, config, FAQ, packages, placeholders, contact email, booking config
  content/pages/*.ts       Final copy for each page, legal documents and email-adjacent labels
  shared/                  Pure modules shared by Worker, mock API, browser and tests
    time.ts                IANA timezone helpers, DST-safe local-to-UTC conversion
    availability.ts        Slot generation, booking window, buffer, blackout and slot validation
    validation.ts          Input cleaning, validation and bot checks
    tokens.ts              Random tokens, SHA-256, HMAC, constant-time compare
    ics.ts                 RFC 5545 invite builder (fold, escape, UTC dates, METHOD REQUEST/CANCEL)
    emails.ts              Plain-text + minimal HTML email templates (booking, contact, workload check)
    workload.ts            Certificate Workload Check options, states, consent text/version, calculation
    rate.ts / reminders.ts Hourly rate windows and reminder window
    types.ts               Shared types
  templates/               Layout, head/meta/JSON-LD, header, footer, stamp, palette
  pages/                   Page renderers and the route table (routes.ts)
  styles/                  tokens.css, base.css, components.css, pages.css, subpages.css, booking.css
  scripts/                 main.ts plus page scripts (home, book, confirmed, manage, contact, workload, ...)
worker/index.ts            Cloudflare Worker: /api routes, Resend, D1, cron reminders, CRM hook
mock-api/server.mjs        Local pure-Node API with JSON store and .eml outbox
migrations/0001_init.sql   D1 schema and the partial unique index that blocks double booking
migrations/0002_workload.sql  D1 schema for workload_checks (Certificate Workload Check submissions)
scripts/                   generate-pages.mjs, check-placeholders.mjs, check-typography.mjs, dev.mjs, make-og.mjs
public/                    Fonts, favicon, manifest, robots.txt, llms.txt, OG PNGs, _headers
docs/                      PROGRESS.md, design.md (internal design notes)
tests/                     node:test files (availability, validation/tokens/rate, ICS/emails, workload, mock API)
design/og/                 OG SVG sources (1200x630)
```

Generated HTML files at the project root (`index.html`, `product/index.html`, ...) are build artifacts. They are listed in `.gitignore` and recreated by `generate`.

### Changing facts

Edit `src/content/site.ts` for the contact email, the workload check path (`TOOL_URL` = `/workload-check/`), pricing mode, legal entity, desk hours, booking configuration and FAQ/packages. The website shows no postal address; the operator line is "Jaafar Slyman, doing business as FlowPoint AI". Edit `src/content/pages/*` for page copy. Run `npm run generate` or `npm run dev`.

Placeholders (`{{LIKE_THIS}}`) render as a vermilion highlight in dev. `TODO.md` is the owner action list.

### Booking configuration

In `src/content/site.ts` (`BOOKING`) and mirrored by `OWNER_TIMEZONE` in `wrangler.jsonc`:

- owner timezone (default `America/New_York`), working days (Mon–Fri), owner hours (10:00–16:00), slot 30 minutes, buffer 15 minutes, minimum notice 12 hours, booking window 21 days, blackout dates, optional meeting link.
- Slots start every 45 minutes (30 + 15) inside owner hours, so 8 slots per working day. Times are stored and sent as UTC; the browser renders them with `Intl` in the visitor's timezone.

### API contract (Worker and mock API)

| Method and path | Body / query | Success | Errors |
| --- | --- | --- | --- |
| `GET /api/availability?from=YYYY-MM-DD&to=YYYY-MM-DD` | owner-local dates, max 31 days | `{ slots: ISO[], timezone }` | 400 `invalid_range` |
| `POST /api/book` | `{ slot_start (epoch sec), name, email, agency, agency_size, ams, note, visitor_tz, consent, website, startedAt }` | `{ id, slot_start (ISO), manage_url }` | 400 `validation`/`invalid_request`, 409 `slot_taken`/`slot_unavailable`, 429 `rate_limited` |
| `GET /api/booking?token=...` | — | `{ booking }` (public fields only) | 404 `invalid_token` |
| `POST /api/booking/cancel` | `{ token }` | `{ ok: true, status: "cancelled" }` (idempotent) | 404 `invalid_token` |
| `POST /api/booking/reschedule` | `{ token, slot_start (epoch sec) }` | `{ ok, id, slot_start, manage_url }` | 404, 409 `slot_taken`, 429 |
| `POST /api/contact` | `{ name, email, agency, message, website, startedAt }` | `{ ok: true }` | 400, 429 |
| `POST /api/unsubscribe` | `{ email, website, startedAt }` | `{ ok: true }` always for valid email | 400, 429 |
| `POST /api/workload` | `{ email, answers: { requests, minutes, redo, handler, system }, agency_size, state, rate, consent, lead_token, website, startedAt }` | `{ ok: true, emailed, result: { weeklyHours, monthlyHours, hourlyRate, monthlyCost, requestsPerWeek, minutesEach, baseWeeklyHours, redoWeeklyHours } }` | 400 `validation`/`invalid_request`, 429 `rate_limited` |
| `POST /unsubscribe/?email=...` | form body `List-Unsubscribe=One-Click` (RFC 8058 one-click, no Origin) | 200, empty body, address added to `suppression` | 400 |

Security details:

- Double booking is prevented by a partial unique index: `CREATE UNIQUE INDEX ... ON bookings(slot_start) WHERE status = 'confirmed'`. The insert handles the constraint error and returns `slot_taken`. Reschedule is a single D1 batch (cancel old + insert new), so either both happen or neither.
- Manage tokens are random 128/256-bit values. Only their SHA-256 hash is stored. The Worker derives the token deterministically from the booking id and `MANAGE_TOKEN_SECRET` so the hourly reminder can include a working manage link without storing the raw token. Mock API stores a random token hash.
- Rate limits use a keyed HMAC of the client IP (never the raw IP). 5 bookings per hour, 5 Workload Check submissions per hour, 10 contact messages per hour, 10 unsubscribe attempts per hour. `rate_limits` rows are keyed by action + client hash + hourly window.
- Input is cleaned and validated server-side. Requests must be JSON with a 32 KB cap. Cross-origin POSTs are rejected. Security headers are set on every API response; `_headers` sets CSP and related headers for static assets.
- Unsubscribe always returns the same success response for a valid address (no address enumeration). Suppressed addresses receive no reminders or marketing mail, but still receive transactional mail for a booking they just made.
- No secrets or personal data are logged. Email failures are logged as counts/HTTP status only.

### Reminders

`scheduled` runs hourly (`0 * * * *`): confirmed bookings starting in 23–25 hours with `reminder_sent = 0` get a reminder; suppressed addresses are skipped; every due row is marked `reminder_sent = 1` so the job is idempotent.

### Optional CRM webhook

Set Worker var `CRM_WEBHOOK_URL` and secret `CRM_WEBHOOK_SECRET`. The Worker POSTs JSON with header `X-FlowPoint-Signature: <hex HMAC-SHA256(body, CRM_WEBHOOK_SECRET)>`:

- `booking.created`: `{ type, id, name, email, agency, agency_size, ams, note, slot_start, slot_end, visitor_tz, sent_at }`
- `booking.rescheduled`: `{ type, id, previous_id, email, slot_start, sent_at }`
- `contact.created`: `{ type, id, name, email, agency, message, sent_at }`
- `workload_check`: `{ type, id, email, answers, agency_size, state, rate, lead_token, consent_text_version, consent_at, weekly_hours, monthly_hours, monthly_cost, suppressed, sent_at }`

Delivery failures are swallowed (a status code is logged) and never block the user's request.

## Tests

```bash
npm test
```

Covers: DST changes in both owner and visitor timezones, minimum notice, buffer, blackout dates, window, collision, token hashing, ICS format and folding, email templates, input validation, bot checks, rate-limit windows, mock API booking/cancel/reschedule atomicity, reminders, the Workload Check calculation against twelve original-tool samples, consent and lead-token validation, Workload Check emails and headers, the one-click unsubscribe POST, and the dev outbox page. The local mock API test starts a real HTTP server on an ephemeral port in a temporary data folder.

## Deploy to Cloudflare (step by step)

You need a Cloudflare account, a GitHub repository, and a Resend account.

### 1. Fill content placeholders first (recommended)

Complete the items in `TODO.md`. Run `npm run check:placeholders` until it passes. If you must launch with known placeholders, set GitHub repository variable `ALLOW_PLACEHOLDERS=1` (Settings → Secrets and variables → Actions → Variables) and document what remains.

### 2. Create the D1 database

On a computer (not Termux) or in the Cloudflare dashboard:

```bash
npx wrangler@4 login
npx wrangler@4 d1 create flowpoint-db
```

Copy the `database_id` from the output and replace `{{D1_DATABASE_ID}}` in `wrangler.jsonc`.

You can also create the database in the Cloudflare dashboard (Storage & Databases → D1) and copy its ID.

### 3. Prepare Resend (transactional email)

1. Create a Resend account.
2. Add domain `flowpoint.sbs` and add the DNS records Resend shows (SPF, DKIM, and a DMARC record).
3. Wait for verification.
4. Create an API key. This becomes the Worker secret `RESEND_API_KEY`.

Emails are sent from `FlowPoint <info@flowpoint.sbs>`, reply-to `info@flowpoint.sbs`. The owner notification address is also `info@flowpoint.sbs`. Change `FROM_ADDRESS` / `OWNER_EMAIL` in `wrangler.jsonc` vars if needed (the domain must still be verified in Resend).

### 4. Create a Cloudflare API token for GitHub

In Cloudflare dashboard → My Profile → API Tokens → Create Token. Use the "Edit Cloudflare Workers" template and add D1 Edit permission for your account. Save the token and your Account ID (Workers & Pages overview) as GitHub repository secrets:

| GitHub secret | Where it goes | Notes |
| --- | --- | --- |
| `CLOUDFLARE_API_TOKEN` | GitHub Actions + wrangler | Used for migrations and deploy |
| `CLOUDFLARE_ACCOUNT_ID` | GitHub Actions + wrangler | Account ID |
| `RESEND_API_KEY` | Worker secret | Resend API key |
| `CRM_WEBHOOK_SECRET` | Worker secret | Only needed if you set `CRM_WEBHOOK_URL`. Leave empty otherwise; the secret step still runs with an empty value unless you remove it. |
| `IP_HASH_SALT` | Worker secret | Any long random string |
| `MANAGE_TOKEN_SECRET` | Worker secret | Any long random string; changing it invalidates old manage links |

Generate random values with `openssl rand -hex 32`.

Worker vars (not secrets) are in `wrangler.jsonc`: `OWNER_TIMEZONE`, `SITE_URL`, `FROM_ADDRESS`, `OWNER_EMAIL`, `MEETING_LINK`, and optional `CRM_WEBHOOK_URL`. Edit them there or in the Cloudflare dashboard (Workers → flowpoint-site → Settings → Variables). Owner timezone is also duplicated in `src/content/site.ts` for the browser; keep both in sync.

### 5. Push to main

`.github/workflows/deploy.yml` runs on push to `main` (or manually from the Actions tab):

1. install (`npm ci`)
2. typecheck (`npm run typecheck`)
3. tests (`npm test`)
4. placeholder check (`npm run check:placeholders`)
5. build (`npm run build`)
6. D1 migrations (`wrangler d1 migrations apply DB --remote`)
7. deploy static assets and Worker with `cloudflare/wrangler-action` (`wrangler deploy`)
8. set Worker secrets (`RESEND_API_KEY`, `CRM_WEBHOOK_SECRET`, `IP_HASH_SALT`, `MANAGE_TOKEN_SECRET`)

If any step fails, open the Actions log. The most common causes: missing secret, `{{D1_DATABASE_ID}}` not replaced, or placeholders not filled.

### 6. Smoke test after deploy

1. Open https://flowpoint.sbs and check every page and link.
2. Book a call on `/book`. Check that you get the confirmation email with `.ics`, and that `info@flowpoint.sbs` gets the owner notification.
3. Import the `.ics` into a calendar app.
4. Use "Change or cancel" from the email. Cancel and reschedule. Confirm the emails.
5. Send a contact message and check both emails.
6. Test `/unsubscribe` and the one-click unsubscribe POST (an empty body with `List-Unsubscribe=One-Click` sent to `/unsubscribe/?email=...` returns 200 and adds the address to suppression).
7. Open `/workload-check/`, finish the eight questions with `?l=test-token-123`, tick consent and send. Check the receipt, the visitor email and the owner notification, and confirm the `workload_checks` row has the consent version, consent time and lead token.
8. Confirm the hourly cron ran (Cloudflare dashboard → Workers → flowpoint-site → Logs / Cron triggers).
9. Check `https://flowpoint.sbs/.well-known/security.txt`, `/sitemap.xml`, `/robots.txt`, `/llms.txt`.

### Custom domain

The Worker serves the site. Add `flowpoint.sbs` as a Custom Domain or route in the Cloudflare dashboard for the Worker. DNS for the Resend records must stay in place.

## Not built here

- WebGL / Three.js scene. The 3D skill was reviewed; an optional WebGL layer was skipped because a canvas scene would not add meaning to this editorial brief and would risk the performance budget. The live desk is DOM + GSAP.
- React and framework-specific GSAP skills. The stack is vanilla TypeScript by requirement.

## Current "as is" deployment (Freebuff Sites)

A public deployment exists at **https://flowpoint-ai-34xv5f.freebuff.site** (production) and **https://flowpoint-ai-34xv5f-preview.freebuff.site** (preview). These are Freebuff Sites URLs, not `flowpoint.sbs`.

How it is built:

- Worker bundle: `npx esbuild worker/index.ts --bundle --format=esm --target=es2022 --platform=neutral --outfile=build/worker.js`
- Assets: `ALLOW_PLACEHOLDERS=1 npm run build`, then copy `dist/` to `sites-dist/` and remove `sites-dist/.well-known` (Sites rejects hidden asset folders).
- Manifest: `deploy.json` at the project root (Worker `build/worker.js` + `sites-dist/` assets).
- Database: Sites D1 binding `DB`. The Worker applies `worker/schema.ts` on the first API request, so no separate migration step is needed. Secrets `IP_HASH_SALT` and `MANAGE_TOKEN_SECRET` are set in the Sites environments.
- Site ID: `.sites/site-id.txt` (gitignored).

What works on that deployment: every page, the Certificate Workload Check (the receipt shows on screen and the row is saved in `workload_checks`; the Worker creates the table from `worker/schema.ts` on the first API request), the one-click unsubscribe POST, availability, booking, double-booking protection, reschedule, cancel, contact and unsubscribe. What does not: **emails are not sent** (no `RESEND_API_KEY` is set, so the Worker skips Resend; booking, contact and Workload Check still save, and the Workload Check receipt says it could not email the receipt), the hourly reminder cron does not run (Sites has no cron trigger), and `/.well-known/security.txt` is absent because Sites excludes hidden asset folders. Manage and email links use the live deployment origin automatically because `SITE_URL` is not set there. The last production deploy is dated 2026-12-25 (`flowpoint-redesign-prod-1225`) and includes the conversion redesign and the tool-first Workload Check. An earlier deploy the same day (`flowpoint-prod-workload-0001`) added the Workload Check.

## Licenses

See `LICENSES.md` and the `licenses/` folder.

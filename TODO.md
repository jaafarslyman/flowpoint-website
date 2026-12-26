# TODO — owner actions before launch

Top priority: **TODO(owner) Confirm the operator name.** The site now names the operator as "Jaafar Slyman, doing business as FlowPoint AI" (set once in `src/content/site.ts`, `LEGAL_ENTITY`). FlowPoint AI is not registered as a company yet. Have the legal pages re-reviewed the day the company is registered and update the operator name in `LEGAL_ENTITY` if it changes.

## Placeholders in content (must match `npm run check:placeholders`)

Each token below appears in the site content and is highlighted on the page in dev. Replace them in `src/content/site.ts` and `src/content/pages/*`, then run `npm run check:placeholders`.

- [ ] `{{LEGAL_UPDATED_DATE}}` — Set the last-updated date on the Privacy policy and Terms of service.
- [ ] `{{CONFIRM: list the AI provider only if it processes visitor data}}` — Confirm whether the AI provider processes visitor data; list it in the privacy policy only if it does.
- [ ] `{{CONFIRM: add the EEA/UK representative and transfer mechanism wording if you intend to market in those regions}}` — Decide whether to market in the EEA/UK; add representative and transfer wording if so.
- [ ] `{{CONFIRM: transfer safeguards}}` — Add the international transfer safeguards used (for example standard contractual clauses).
- [ ] `{{OTHER_SUBPROCESSORS}}` — List any subprocessors beyond Cloudflare and Resend, or remove the placeholder.
- [ ] `{{RETENTION_PERIOD}}` — Set the booking, contact and Workload Check record retention period in the privacy policy.
- [ ] `{{LIABILITY_CAP}}` — Set the liability cap amount in the terms of service.
- [ ] `{{GOVERNING_STATE}}` — Set the governing-law state in the terms of service.
- [ ] `{{VENUE}}` — Set the exclusive venue (county and state) in the terms of service.
- [ ] `{{D1_DATABASE_ID}}` in `wrangler.jsonc` — Replace with the D1 `database_id` from `wrangler d1 create flowpoint-db`. This file is config, not content, so it is not in the content placeholder list. The Worker deploy fails until it is replaced.

## Legal review

- [ ] TODO(owner) Have a licensed attorney review the Privacy policy and Terms of service, fill the placeholders above, and confirm they match actual practice (especially data retention, subprocessors, the Workload Check consent record and link token, and governing law) before launch, and again on the day the company is registered. Do not add a visible "not legal advice" banner on the live pages.
- [ ] TODO(owner) Confirm the Workload Check consent wording ("a small number of follow-ups") and the follow-up practice match what you will actually send. The exact text is stored with each record as consent version `workload-consent-2026-12-25`.
- [ ] TODO(owner) Confirm the owner timezone (`America/New_York` default in `src/content/site.ts` and `wrangler.jsonc`), working days, working hours and blackout dates. The booking times depend on these.

## Certificate Workload Check (now at /workload-check/ on this site)

- [ ] TODO(owner) The old external deployment is still live at certifiedworkloadchecker.vercel.app. Take it down, or redirect it to https://flowpoint.sbs/workload-check/ after launch, so the old address cannot collect submissions outside this site's consent, retention and unsubscribe rules.
- [ ] TODO(owner) Apply the new migration before launch: `npx wrangler@4 d1 migrations apply DB --remote` (creates `workload_checks` from `migrations/0002_workload.sql`). The Freebuff Sites deployment creates the table from `worker/schema.ts` on the first API request.
- [ ] TODO(owner) After Resend is verified, test the Workload Check once on the live domain: the receipt shows on screen, the visitor gets "Your Certificate Workload Check", info@flowpoint.sbs gets the owner notification with every field and the lead token, the List-Unsubscribe headers are present, and the one-click POST to /unsubscribe/?email=... adds the address to suppression.
- [ ] TODO(owner) Confirm whether `workload_checks` rows should go into a CRM or marketing list. Suppressed addresses must never be added to a marketing list; the API only flags them.
- [ ] TODO(owner) Use `?l=TOKEN` (6 to 32 letters, digits, dash or underscore) in cold-email links to https://flowpoint.sbs/workload-check/ so the lead token is stored with the submission. No cookies or trackers are used.
- [ ] TODO(owner) Set `CRM_WEBHOOK_URL` (and `CRM_WEBHOOK_SECRET`) if you want the signed `workload_check` CRM event. It carries the lead token.

## Cloudflare and email setup

- [ ] TODO(owner) Create the D1 database (`npx wrangler@4 d1 create flowpoint-db`) and put its `database_id` in `wrangler.jsonc`.
- [ ] TODO(owner) Verify the sending domain `flowpoint.sbs` in Resend and add the DNS records Resend gives you (SPF, DKIM, and DMARC). Until then booking and Workload Check emails will not send.
- [ ] TODO(owner) Add GitHub repository secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `RESEND_API_KEY`, `CRM_WEBHOOK_SECRET` (optional, only if `CRM_WEBHOOK_URL` is set), `IP_HASH_SALT` (random string), `MANAGE_TOKEN_SECRET` (random string). Do not commit them.
- [ ] TODO(owner) Set Worker vars as needed: `OWNER_TIMEZONE`, `SITE_URL`, `FROM_ADDRESS`, `OWNER_EMAIL`, `MEETING_LINK`, `CRM_WEBHOOK_URL`.
- [ ] TODO(owner) The CI placeholder check fails until placeholders are filled. That is deliberate. To launch with known placeholders, set repository variable `ALLOW_PLACEHOLDERS=1`; otherwise fill them first.
- [ ] TODO(owner) Test the booking flow once against the deployed Worker: book, check both emails, import the `.ics` into a calendar app, cancel and reschedule, and confirm the reminder runs in the 23–25 hour window.

## Social and icons

- [ ] TODO(owner) Export PNGs from the SVG OG sources in `design/og/` (1200x630) to `public/og/*.png` and update the meta/OG tags in `src/templates/layout.ts` before launch. Social platforms need PNG or JPG.
- [ ] TODO(owner) Export a PNG `apple-touch-icon.png` (180x180) from `public/apple-touch-icon.svg` if you need support on older iOS versions, and add it to the page head and manifest.

## Typography and QA

- [ ] Note: `npm run check:typography` (also part of `npm run build` and `npm run check`) fails the build if any text is set below 14px, or below 13px in mono. If you add a smaller label, raise it or change the token in `src/styles/tokens.css`.
- [ ] The `qa/before/` and `qa/after/` screenshots (390 and 1440 for `/`, `/workload-check/`, `/packages/`, `/book/`) are in the gitignored `qa/` folder. Re-take them after any visual change.

## Content checks

- [ ] TODO(owner) Read the /packages and /faq pages once more after filling placeholders, and confirm the $300 per month + $1,000 setup price is current.
- [ ] TODO(owner) Confirm the "Built for / Not for" lists match your target market.

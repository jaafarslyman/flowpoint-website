# TODO — owner actions before launch

Top priority: **TODO(owner) Replace the operator name.** FlowPoint AI is not registered as a company yet. Until it is, the operator is "Jaafar {{LAST_NAME}}, doing business as FlowPoint AI". Have the legal pages re-reviewed the day the company is registered and replace the operator name everywhere it appears (privacy policy, terms of service, footer, config).

## Placeholders in content (must match `npm run check:placeholders`)

Each token below appears in the site content and is highlighted on the page in dev. Replace them in `src/content/site.ts` and `src/content/pages/*`, then run `npm run check:placeholders`.

- [ ] `{{LAST_NAME}}` — Replace with the owner's legal last name (operator name until the company is registered).
- [ ] `{{POSTAL_ADDRESS}}` — Add the business postal address used in the footer, legal pages and email footer.
- [ ] `{{LEGAL_UPDATED_DATE}}` — Set the last-updated date on the Privacy policy and Terms of service.
- [ ] `{{FOUNDER_BIO_ONE_SENTENCE}}` — Add one true sentence about Jaafar for the About page. Also replace the placeholder highlight in `src/content/pages/about.ts`.
- [ ] `{{CONFIRM: cancellation terms, for example month to month after setup}}` — Confirm the cancellation terms and replace FAQ item 10.
- [ ] `{{CONFIRM: add a statement about whether data is used to train models only after verifying the AI provider's current terms}}` — Verify the AI provider's current terms, then add or remove the data-training statement on /trust.
- [ ] `{{CONFIRM: reply time}}` — Confirm the reply time shown on /contact.
- [ ] `{{CONFIRM: list the AI provider only if it processes visitor data}}` — Confirm whether the AI provider processes visitor data; list it in the privacy policy only if it does.
- [ ] `{{CONFIRM: add the EEA/UK representative and transfer mechanism wording if you intend to market in those regions}}` — Decide whether to market in the EEA/UK; add representative and transfer wording if so.
- [ ] `{{CONFIRM: transfer safeguards}}` — Add the international transfer safeguards used (for example standard contractual clauses).
- [ ] `{{OTHER_SUBPROCESSORS}}` — List any subprocessors beyond Cloudflare and Resend, or remove the placeholder.
- [ ] `{{RETENTION_PERIOD}}` — Set the booking and contact record retention period in the privacy policy.
- [ ] `{{LIABILITY_CAP}}` — Set the liability cap amount in the terms of service.
- [ ] `{{GOVERNING_STATE}}` — Set the governing-law state in the terms of service.
- [ ] `{{VENUE}}` — Set the exclusive venue (county and state) in the terms of service.
- [ ] `{{D1_DATABASE_ID}}` in `wrangler.jsonc` — Replace with the D1 `database_id` from `wrangler d1 create flowpoint-db`. This file is config, not content, so it is not in the content placeholder list. The Worker deploy fails until it is replaced.

## Legal review

- [ ] TODO(owner) Have a licensed attorney review the Privacy policy and Terms of service, fill the placeholders above, and confirm they match actual practice (especially data retention, subprocessors and governing law) before launch, and again on the day the company is registered. Do not add a visible "not legal advice" banner on the live pages.
- [ ] TODO(owner) Confirm the owner timezone (`America/New_York` default in `src/content/site.ts` and `wrangler.jsonc`), working days, working hours and blackout dates. The booking times depend on these.

## Workload Check tool (hosted separately at https://certifiedworkloadchecker.vercel.app/)

- [ ] TODO(owner) The live tool currently says "No list, no sequence." under the email field. That contradicts the /workload-check page and the outreach plan. Correct it before sending any cold email.
- [ ] TODO(owner) Add a privacy policy link and a postal address to the tool.
- [ ] TODO(owner) The tool is hosted on Vercel Hobby, which is restricted to non-commercial use. Move it to Cloudflare or a paid Vercel plan before outreach.
- [ ] TODO(owner) The site links to the tool at `TOOL_URL` in `src/content/site.ts`. Change it there if the tool moves.

## Cloudflare and email setup

- [ ] TODO(owner) Create the D1 database (`npx wrangler@4 d1 create flowpoint-db`) and put its `database_id` in `wrangler.jsonc`.
- [ ] TODO(owner) Verify the sending domain `flowpoint.sbs` in Resend and add the DNS records Resend gives you (SPF, DKIM, and DMARC). Until then booking emails will not send.
- [ ] TODO(owner) Add GitHub repository secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `RESEND_API_KEY`, `CRM_WEBHOOK_SECRET` (optional, only if `CRM_WEBHOOK_URL` is set), `IP_HASH_SALT` (random string), `MANAGE_TOKEN_SECRET` (random string). Do not commit them.
- [ ] TODO(owner) Set Worker vars as needed: `OWNER_TIMEZONE`, `SITE_URL`, `FROM_ADDRESS`, `OWNER_EMAIL`, `MEETING_LINK`, `CRM_WEBHOOK_URL`.
- [ ] TODO(owner) The CI placeholder check fails until placeholders are filled. That is deliberate. To launch with known placeholders, set repository variable `ALLOW_PLACEHOLDERS=1`; otherwise fill them first.
- [ ] TODO(owner) Test the booking flow once against the deployed Worker: book, check both emails, import the `.ics` into a calendar app, cancel and reschedule, and confirm the reminder runs in the 23–25 hour window.

## Social and icons

- [ ] TODO(owner) Export PNGs from the SVG OG sources in `design/og/` (1200x630) to `public/og/*.png` and update the meta/OG tags in `src/templates/layout.ts` before launch. Social platforms need PNG or JPG.
- [ ] TODO(owner) Export a PNG `apple-touch-icon.png` (180x180) from `public/apple-touch-icon.svg` if you need support on older iOS versions, and add it to the page head and manifest.

## Content checks

- [ ] TODO(owner) Read the /packages and /faq pages once more after filling placeholders, and confirm the $300 per month + $1,000 setup price is current.
- [ ] TODO(owner) Confirm the "Built for / Not for" lists match your target market.

# Issues Seen – QA Review Full Capture

**Facts only – no interpretation or recommendations.**

1. **Cloudflare Insights beacon blocked by CSP** – `Loading the script 'https://static.cloudflareinsights.com/beacon.min.js/...' violates the following Content Security Policy directive` appears on every page load.

2. **Mobile "Skip to content" button overlaps error summary** – In the book step‑2 validation shot (mobile), the skip-link is positioned atop the error summary, making it difficult to activate.

3. **Workload submit button never disabled before consent** – When the user clicks Submit without checking consent, the error appears but the button was not disabled beforehand; the POST proceeds and returns the mock receipt.

4. **No dedicated sign‑off rule page** – The sign‑off rule is not a standalone page; it is the section `03-the-sign-off-rule.png` inside `/trust/`.

5. **Empty‑week booking state not reachable** – After 12 consecutive clicks of `[data-week-next]`, the empty‑week state (`[data-booking-empty]`) never appeared.

6. **Pages without a visible primary button** (no `40‑hover‑primary‑button.png` captured):
   - about, book (step 1), faq, privacy, terms, notfound, book‑confirmed, unsubscribe.

7. **Pages without a visible link suitable for focus** (no `41‑focus‑text‑link.png` captured):
   - about, book (step 1), faq, privacy, terms, notfound, book‑confirmed, unsubscribe.

8. **Desktop hero document height** – 5230 px vs mobile 6889 px (reflected in first‑screen shots).

9. **Horizontal scroll** – Not observed on any standard page across either viewport.

10. **No page‑error state** – No observed "page error" screens beyond validation errors in book step‑2.

11. **Lagom CTA** – Not captured (absent from live pages).

12. **npx** – Not applicable; no local Node/Playwright environment.

13. **CSP blocks inline `<style>` addStyleTag** – Confirmed; CSSOM (`el.style.setProperty`) used instead.

14. **Slicing limit** – Section shots capped at ≤ 1400 px tall with ~100 px overlap; larger sections split into multiple images.

15. **Booking dry‑run interception** – `POST /api/book` fulfilled with `{manage_url:'...?token=faketoken123'}`; success screen stamped ticket after 820 ms.

16. **Workload submit mock** – `POST /api/workload` fulfilled with `{"ok":true}`; test@example.com filled; receipt shown; status "Sending your result...".

17. **Home hero animation moments** – Three captured moments (t000ms, t0700ms, t2500ms) showing desk‑sample before/after approve.

18. **Mobile menu open / search open / header on scroll** – Captured at both viewports; mobile has menu‑open, search‑open, header‑on‑scroll; desktop only search‑on‑scroll and header‑on‑scroll.

19. **FAQ all expanded** – Full‑page shot with sticky hidden; first‑screen shot with sticky visible; 13 questions, 12 opened.

20. **Book states (both viewports)** – step1 day‑time‑selected, step2 details‑empty, step2 validation‑errors (mobile only), step3 confirm, success stamped ticket, confirmed page with fake token, calendar‑failure banner, fallback note close‑up.

21. **Workload‑check states** – steps 01‑09, consent unchecked, consent submit error, consent checked, result top/scrolled, receipt shown, counter 9, error/shown true.

22. **Image format** – Full‑page screens kept as PNG; section shots converted to high‑quality JPEG where they were larger; zip currently 58 MB (target < 40 MB not met).

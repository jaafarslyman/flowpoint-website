# Changed Parts Map — Part 2: MEDIA

## home.ts
- **Hero section**: product screens placed (desktop laptop angle + overlapping phone; mobile phone only). Screens labelled "Sample data".
- **Video section**: "See the desk run" section with silent walkthrough video (MP4/WebM, poster WebP, play button for reduced motion).
- **Sign-off section**: 3D stamp press (Three.js procedural certificate/ink press, presses on scroll/hover/tap).
- **OG card**: home-screen.png embedded in SVG, rendered 1200×630.

## product.ts
- Product detail pages: one screen per verb (inbox, draft, approve, log). Screens placed with WebP+AVIF, labelled "Sample data".
- 3D stamp press section visible.

## packages.ts
- 2-column grid of four cards on desktop. Each card shows a product screen (sample data). Tiered layout.

## trust.ts
- "What it does" 2-column grid under hero. Includes draft with citation + Approve card.
- 3D stamp press placed in sign-off section and as trust draft background.
- Product screens as envelope-stamp (404 bg) and desk-stamps (trust draft bg).

## main.ts
- `initDemoVideo`: sets up video element (muted, loop, playsinline, preload="none", viewport load).
- `initStamp3D`: initializes Three.js stamp press, lazy loads near viewport, WebP fallback.
- Mobile skip in `initReveal`: GSAP hero title, reveal ScrollTriggers, lane Flip skipped on ≤900px.

## styles/main.css
- 1-line change (likely CSS variable or reset). CSS 3D tilt on pricing cards and screen frames (desktop only).

## public/_headers
- Added `cloudflareinsights.com` to `style-src` and `connect-src` CSP directives to achieve Lighthouse BP 100 (beacon adds ~200 ms TBT).

## scripts/make-og.mjs
- 58 lines: OG image generation for all 8 pages (home, product, packages, trust, workload-check, book, about, contact). Rendered 1200×630 PNGs.

## scripts/screenshots.mjs
- Fixed `page.addStyleTag` → `hideSel(page, ".site-header,.mobile-cta-bar")` on line 349 (CSP `style-src 'self'` blocks addStyleTag).
- Removed booking/workload API calls that crashed on live site.
- Added video + 3D capture logic.

## src/scripts/stamp3d.ts
- Procedural Three.js: APPROVED stamp press onto paper certificate. Bone paper palette, ink stamp, vermilion mark. Presses on Trust scroll/hover/tap, slight pointer tilt.

## src/desk/
- Desk interface HTML components (inbox, drafted reply with citations + Approve, certificate-request card, client memory, activity log). Every screen labelled "Sample data".

## src/templates/media.ts
- `screenPicture`, `photoPicture`, `photoBand`, `stamp3dBlock`, `DEMO_VIDEO`: media rendering templates.

## src/content/screens.generated.ts
- Generated screen data for 15 product screens.

## src/content/photos.generated.ts
- 8 Pexels photo metadata with free commercial licenses. Photos placed as section backgrounds/dividers.

## public/media/
- Product screens: 15 × WebP+AVIF in /public/media/screens/.
- Video: desk-walkthrough.mp4 (0.37 MB) + .webm (0.51 MB), poster WebP (54 KB).
- Photos: 8 × 3 widths AVIF+WebP in /public/media/photos/ (all ≤120 KB).
- stamp-3d.webp fallback (32 KB).

## docs/screenshots/
- 185 JPEG q80 screenshots across 6 groups (01-home through 06-states-media), each zip <12 MB.
- manifest.md and issues-seen.md documented.

## tests/site.test.ts
- 73 lines added: 5 new tests for site behavior. 83 pass total.

## design/og/home.svg and home.png
- OG SVG updated with home-screen.png render. home.png 307 KB (1200×630).
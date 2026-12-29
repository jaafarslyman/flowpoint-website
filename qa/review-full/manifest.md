# QA Review Full Capture Manifest

**Generated:** 2026-12-25  
**Source:** Production https://flowpoint-ai-34xv5f.freebuff.site  
**Tool:** Cloud Playwright screenshot capture (no local browser)  

## Overview
- **Total images:** 472 (PNG + JPEG) across mobile and desktop viewports
- **Pages captured:** 17 slugs (home, product, packages, trust, about, contact, faq, privacy, terms, colophon, unsubscribe, notfound, book, workload-check, book-confirmed, book-manage, kit)
- **Viewports:** Mobile 390×844 (dsf 2), Desktop 1440×900 (dsf 1)
- **Zip file:** `flowpoint-review-full.zip` (58 MB, deflate compressed)
- **Size limit:** Target < 40 MB; current zip 58 MB (PNG/JPEG mix)

## Image structure
Each page slug has its own folder under `mobile/` or `desktop/`. Standard passes per viewport:

| Pass | File name | Description |
|------|-----------|-------------|
| 00‑first-screen | `00-first-screen.png` / `00-first-screen.jpg` | Initial viewport shot, sticky elements visible |
| 01‑site-header | `01-site-header.png` / `01-site-header.jpg` | Header region |
| 02‑fullpage | `02-fullpage.png` / `02-fullpage.png` | Full‑page PNG (kept as PNG per spec) |
| 03+ | `03‑*.png` / `03‑*.jpg` | Sliced section shots ≤ 1400 px tall, ~100 px overlap |

State‑specific shots vary by page (see historical memory for full list: book steps, workload‑check steps, home hero moments, FAQ expanded, etc.). Hover/focus desktop shots (`40‑hover‑primary-button.png`, `41‑focus‑text-link.png`) are included where a primary button or visible link exists.

## Per‑viewport file counts (approx)
- **Mobile:** 17 slugs × ~28 files ≈ 472 total (includes state shots, hover/focus, footers)
- **Desktop:** same count, with additional hover/focus where applicable

## Known issues (see `issues-seen.md`)
- Cloudflare beacon CSP error on every page load
- Mobile "Skip to content" overlaps book step‑2 validation summary
- Workload submit button never disabled before consent click
- No dedicated sign‑off rule page (section inside `/trust/`)
- Empty‑week booking state not reachable in 12 weeks
- No primary button/link on several pages (about, book‑step1, faq, privacy, terms, notfound, book‑confirmed, unsubscribe)
- Desktop hero docH 5230 px vs mobile 6889 px

---
*Manifest generated automatically from captured screenshot tree. Pixel dimensions available via `file <png>` output if needed.*
# Licenses

## Self-hosted fonts (SIL Open Font License 1.1)

The site self-hosts Latin-subset WOFF2 files in `public/fonts/`. The OFL license text for each package is copied in `licenses/`.

| Font | Package | Version | License | Source |
| --- | --- | --- | --- | --- |
| Instrument Serif (regular, italic) | `@fontsource/instrument-serif` | see package-lock | SIL OFL 1.1 | https://fonts.google.com/specimen/Instrument+Serif |
| Instrument Sans (variable, weight) | `@fontsource-variable/instrument-sans` | see package-lock | SIL OFL 1.1 | https://fonts.google.com/specimen/Instrument+Sans |
| JetBrains Mono (variable, weight) | `@fontsource-variable/jetbrains-mono` | see package-lock | SIL OFL 1.1 | https://www.jetbrains.com/lp/mono/ |

OFL permits use, embedding and redistribution of the fonts, including bundled with commercial websites. The fonts are not sold by themselves, and the reserved font names are not reused for modified versions.

## Runtime and build libraries

| Library | Use | License | Link |
| --- | --- | --- | --- |
| GSAP 3.13+ (core, ScrollTrigger, SplitText, Flip) | Motion | GreenSock standard license ("no charge" license; free to use, including commercial sites) | https://gsap.com/standard-license |
| Vite | Build and dev server | MIT | https://github.com/vitejs/vite |
| TypeScript | Type checking | Apache-2.0 | https://github.com/microsoft/TypeScript |
| @cloudflare/workers-types | Worker type definitions | BSD-3-Clause / MIT (see package) | https://github.com/cloudflare/workers-types |
| @types/node | Node type definitions | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped |

The Worker runs on Cloudflare Workers (Cloudflare's terms apply). Transactional email is sent through the Resend HTTP API (Resend's terms apply). Neither is bundled into the site's JavaScript.

## Assets created for this site

- The APPROVED stamp, the FlowPoint wordmark and flow mark, favicons, OG compositions, CSS and scripts are original work created for FlowPoint AI. The design direction (not the copy, marks or assets) may be reused under the terms described on /colophon and /design.md.
- No stock photos, icon libraries, trackers, analytics scripts, cookie libraries or third-party CDNs are used.

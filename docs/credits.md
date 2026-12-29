# Media credits

## Stock photos: removed (Part 3 audit, 26 December 2026)

The Part 3 audit removed all stock photos from the site. Reasons:

- Every downloaded source was 1800 px wide, below the 2000 px bar in the brief. Fewer than
  three photos could pass, so the brief's fallback applies: remove all photo bands and rely
  on the product renders.
- The thin "hands typing" band and the other section bands added no information.
- The blurry photo behind the hero devices was removed; the hero now uses a studio gradient.

Removed files: all `public/media/photos/*` (eight Pexels photos) and the `photoBand` /
photo-background markup on /about/, /faq/, /packages/, /product/, /trust/ and the 404 page.
`src/content/photos.generated.ts` is no longer used by any page.

For the record, the removed photos were from Pexels under the
[Pexels License](https://www.pexels.com/license/) (free for commercial use, no attribution
required): Anna Tarazevich (5425649), Ylanite Koppens (18687845), Leticia Alvares (21367059),
cottonbro studio (5474294), Kindel Media (7054757), Valentin Sarte (12048264),
Sora Shimazaki (5668485), RDNE Stock project (7845307).

No attribution is shown anywhere on the site.

## Created media (not stock)

- Product screens in `public/media/screens/`: HTML components built from the site's design
  tokens and rendered with Playwright. All names, policies, emails and log entries are
  invented sample data.
- Video in `public/media/video/`: recorded with Playwright from the same sample desk at
  deviceScaleFactor 2, downscaled to 1920x1080 at 30 fps, with a generated voice-over.
- Voice-over: **Kokoro-82M v1.0** (int8 ONNX, `kokoro-v1.0.int8.onnx` from the kokoro-onnx
  model files, model-files-v1.1), voice **af_heart** (voices-v1.0.bin), speed 0.95.
  Kokoro is Apache-2.0 licensed (hexgrad/Kokoro-82M and the kokoro-onnx packaging), which
  allows commercial use. Script: `docs/voiceover.md`. No XTTS/Coqui or browser speech was used.
- Captions: `desk-walkthrough.vtt` (WebVTT, English, off by default).
- `public/media/stamp-3d.webp`: static render of the Three.js stamp press scene (procedural
  geometry, no model files, no stock assets).

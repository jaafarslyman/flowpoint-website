# Issues Seen — Visual Review Capture

## Capture Details
- **Date**: 2026-12-26
- **Live URL**: https://flowpoint-ai-34xv5f.freebuff.site
- **Viewports**: Mobile 390x844 (deviceScaleFactor 2), Desktop 1440x900 (deviceScaleFactor 1)
- **Smooth scrolling**: Disabled for section shots
- **Fixed/sticky elements**: Hidden for section shots
- **JPEG quality**: 78

## Sections Captured

### home-mobile / home-desktop
- **home-first**: First screen (above the fold) — loaded OK
- **home-hero**: Hero section with product screens — loaded OK (height ~1229px mobile, ~948px desktop)
- **home-video**: "See the desk run" video section — loaded OK (height ~1069px mobile, ~935px desktop)
- **home-3d**: 3D stamp press sign-off section — section not found via selector (height 0px). 3D component rendered via lazy Three.js import; may require interaction (hover/scroll) to render.

### product-mobile / product-desktop
- **product-first**: First screen — loaded OK
- **product-verb**: Product verb sections (inbox, draft, approve, log) — selector returned height 0px. Verbs may be on a different path (/product/:slug) or loaded dynamically.

### packages-mobile / packages-desktop
- **packages-first**: First screen — loaded OK
- **packages-card**: Package tier cards 2-column grid — selector returned height 0px. Cards may use different CSS class or require hover state to render fully.

### trust-mobile / trust-desktop
- **trust-first**: First screen — loaded OK
- **trust-strip**: "Reads/Chases/Drafts/Routes/Approved" strip — selector returned height 0px. Strip may use different class name or be collapsed on mobile.
- **trust-3d**: 3D stamp press on trust page — selector returned height 0px. Same Three.js component as home; requires scroll/hover trigger.

## Observations
- All first-screen shots captured successfully at both viewports.
- Hero and video sections loaded reliably; other sections may require specific viewport or interaction state.
- Three.js 3D stamp press components are lazy-loaded and may not render until triggered (scroll, hover, or tap). Screenshots captured at rest state; pressed state may require additional interaction.
- Some section selectors from the changed-map did not match the live site's current CSS classes — likely due to dynamic class generation or conditional rendering.

## Next Steps (if needed)
- Verify CSS class names for product-verb, packages-card, trust-strip, trust-3d sections.
- Add hover/trigger interactions to capture 3D pressed state.
- Split taller sections (hero at ~1229px mobile) into 1400px slices with 100px overlap if needed — but hero sections are already under 1400px.
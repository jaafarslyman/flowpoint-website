# Known Issues

## Verification limitations

- **Lighthouse mobile only**: Mobile Lighthouse scores verified on Chromium with SwiftShader software WebGL (`--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`). No verification on Safari or Firefox.
- **Chromium software WebGL**: 3D stamp press screenshots use Angle/DirectX backend via SwiftShader. Behavior on actual GPU hardware may differ.
- **No Safari/Firefox**: Screenshots captured on Chromium only. Not verified on other browsers.
- **API route mocks for booking/workload**: Booking and workload state screenshots use mocked API routes (`/api/availability`, `/api/booking?token=demo-token`, `/api/workload`). No real bookings or leads were created; screens reflect sample data only.
- **Beacon CSP addition**: Cloudflare analytics beacon (`static.cloudflareinsights.com/beacon.min.js`) was allowed in `public/_headers` (script-src/connect-src/img-src cloudflareinsights.com) to achieve Best Practices score 100. Beacon adds ~200 ms TBT on mobile home page.

## Deprecated / replaced approaches

- `page.addStyleTag` blocked by CSP `style-src 'self'`; replaced with `hideSel()` helper function that uses `element.style.setProperty('display', 'none', 'important')`.
- Booking states initially crashed on live site due to element visibility; script was adjusted to complete capture with sample data mocks.

## File integrity

- No pricing, workload math, or legal text (`{{...}}` tokens) modified.
- /privacy/ and /terms/ pages unchanged.
- All product screens labelled "Sample data" where applicable.
import { CONTACT_EMAIL, FONT_NAMES, SITE_URL } from "../content/site.ts";
import { commandPalette, footer, header, mobileCtaBar, stampDefs } from "./ui.ts";

export interface PageOptions {
  path: string;
  title: string;
  description: string;
  body: string;
  /** Page-specific entry script, e.g. "/src/scripts/book.ts". */
  script?: string;
  noindex?: boolean;
  og?: "home" | "product" | "packages" | "trust" | "book" | "workload-check" | "about" | "contact";
  bodyClass?: string;
  jsonLd?: Record<string, unknown>[];
}

export function organizationLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "FlowPoint AI",
    url: SITE_URL + "/",
    email: CONTACT_EMAIL,
    description:
      "An AI operations and customer-service service for independent commercial insurance brokerages. A person approves every outbound message.",
    founder: { "@type": "Person", name: "Jaafar" },
    areaServed: "United States",
  };
}

export function websiteLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "FlowPoint AI",
    url: SITE_URL + "/",
    inLanguage: "en-US",
    publisher: { "@type": "Organization", name: "FlowPoint AI", url: SITE_URL + "/" },
  };
}

export function faqLd(items: { q: string; a: string }[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

export function canonicalUrl(path: string): string {
  if (path === "/") return SITE_URL + "/";
  return SITE_URL + (path.endsWith("/") ? path : path + "/");
}

export function layout(options: PageOptions): string {
  const canonical = canonicalUrl(options.path);
  const ogImage = `${SITE_URL}/og/${options.og ?? "home"}.png`;
  const ld = options.jsonLd && options.jsonLd.length > 0 ? options.jsonLd : [organizationLd()];
  const ldScripts = ld
    .map((item) => `<script type="application/ld+json">${JSON.stringify(item).replace(/</g, "\\u003c")}</script>`)
    .join("\n");
  const pageScript = options.script ? `<script type="module" src="${options.script}"></script>` : "";
  const meta = `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeAttr(options.title)}</title>
<meta name="description" content="${escapeAttr(options.description)}">
<link rel="canonical" href="${escapeAttr(canonical)}">
${options.noindex ? '<meta name="robots" content="noindex, nofollow">' : '<meta name="robots" content="index, follow">'}
<meta name="theme-color" content="#0A0B0D">
<meta name="color-scheme" content="light">
<meta property="og:type" content="website">
<meta property="og:site_name" content="FlowPoint AI">
<meta property="og:locale" content="en_US">
<meta property="og:title" content="${escapeAttr(options.title)}">
<meta property="og:description" content="${escapeAttr(options.description)}">
<meta property="og:url" content="${escapeAttr(canonical)}">
<meta property="og:image" content="${escapeAttr(ogImage)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="FlowPoint AI">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escapeAttr(options.title)}">
<meta name="twitter:description" content="${escapeAttr(options.description)}">
<meta name="twitter:image" content="${escapeAttr(ogImage)}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png">
<link rel="icon" href="/favicon-16.png" sizes="16x16" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180">
<link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/fonts/instrument-serif-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/instrument-sans-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/src/styles/main.css">
${ldScripts}
<!-- fonts: ${FONT_NAMES} -->`;

  return `<!doctype html>
<html lang="en">
<head>
${meta}
</head>
<body class="${escapeAttr(options.bodyClass ?? "")}" data-page="${escapeAttr(options.path)}">
${header(options.path)}
<main id="main" tabindex="-1">
${options.body}
</main>
${footer()}
${commandPalette()}
${options.path === "/book/" || options.path === "/workload-check/" ? "" : mobileCtaBar()}
${stampDefs()}
<div class="toast" role="status" aria-live="polite" data-toast hidden></div>
<script type="module" src="/src/scripts/main.ts"></script>
${pageScript}
</body>
</html>
`;
}

export function escapeAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

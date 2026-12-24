import { renderHome } from "./home.ts";
import { renderProduct } from "./product.ts";
import { renderPackages } from "./packages.ts";
import { renderTrust } from "./trust.ts";
import { renderWorkloadCheck } from "./workloadCheck.ts";
import { renderAbout } from "./about.ts";
import { renderFaq } from "./faq.ts";
import { renderBook, renderBookConfirmed, renderBookManage } from "./book.ts";
import { renderContact } from "./contact.ts";
import { renderPrivacy, renderTerms } from "./legal.ts";
import { renderColophon, renderKit, renderNotFound, renderUnsubscribe } from "./misc.ts";

export interface RouteDefinition {
  /** URL path, used for canonical, active nav and routing. */
  path: string;
  /** Output file relative to the project root. */
  file: string;
  render: () => string;
  /** Extra output files that hold the same HTML. */
  aliases?: string[];
  indexable: boolean;
}

export const ROUTES: RouteDefinition[] = [
  { path: "/", file: "index.html", render: renderHome, indexable: true },
  { path: "/product/", file: "product/index.html", render: renderProduct, indexable: true },
  { path: "/packages/", file: "packages/index.html", render: renderPackages, indexable: true },
  { path: "/trust/", file: "trust/index.html", render: renderTrust, indexable: true },
  { path: "/workload-check/", file: "workload-check/index.html", render: renderWorkloadCheck, indexable: true },
  { path: "/about/", file: "about/index.html", render: renderAbout, indexable: true },
  { path: "/book/", file: "book/index.html", render: renderBook, indexable: true },
  { path: "/book/confirmed/", file: "book/confirmed/index.html", render: renderBookConfirmed, indexable: false },
  { path: "/book/manage/", file: "book/manage/index.html", render: renderBookManage, indexable: false },
  { path: "/contact/", file: "contact/index.html", render: renderContact, indexable: true },
  { path: "/faq/", file: "faq/index.html", render: renderFaq, indexable: true },
  { path: "/privacy/", file: "privacy/index.html", render: renderPrivacy, indexable: true },
  { path: "/terms/", file: "terms/index.html", render: renderTerms, indexable: true },
  { path: "/unsubscribe/", file: "unsubscribe/index.html", render: renderUnsubscribe, indexable: false },
  { path: "/colophon/", file: "colophon/index.html", render: renderColophon, indexable: true },
  { path: "/404/", file: "404/index.html", render: renderNotFound, indexable: false, aliases: ["404.html"] },
  { path: "/_kit/", file: "_kit/index.html", render: renderKit, indexable: false },
];

export const INDEXABLE_PATHS = ROUTES.filter((r) => r.indexable).map((r) => r.path);
export const NOINDEX_PATHS = ROUTES.filter((r) => !r.indexable).map((r) => r.path);

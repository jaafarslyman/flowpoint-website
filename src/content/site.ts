// Single source of truth for facts, config and shared copy.
// Change a value here and the whole site follows.

export const SITE_URL = "https://flowpoint.sbs";
export const CONTACT_EMAIL = "info@flowpoint.sbs";
export const FROM_ADDRESS = CONTACT_EMAIL;
export const TOOL_URL = "https://certifiedworkloadchecker.vercel.app/";

// "entry-only" shows only the Certificate Desk price. The other two packages say "Scoped on the call."
export const PRICING_MODE: "entry-only" | "full" = "entry-only";

export const LEGAL_ENTITY = "Jaafar {{LAST_NAME}}, doing business as FlowPoint AI";
export const POSTAL_ADDRESS = "{{POSTAL_ADDRESS}}";
export const LEGAL_UPDATED_DATE = "{{LEGAL_UPDATED_DATE}}";

export const DESK_HOURS = "Mon to Fri, 10:00 to 16:00 (owner time, America/New_York)";
export const FOUNDER_NAME = "Jaafar";

export const FONT_NAMES = "Instrument Serif, Instrument Sans and JetBrains Mono";

// Booking configuration. Mirrored as Worker vars where needed.
export const BOOKING = {
  ownerTimezone: "America/New_York",
  // 0 = Sunday ... 6 = Saturday. Default Mon to Fri.
  workingDays: [1, 2, 3, 4, 5] as number[],
  // Owner-local opening hours, "HH:MM".
  openTime: "10:00",
  closeTime: "16:00",
  slotMinutes: 30,
  bufferMinutes: 15,
  minNoticeHours: 12,
  windowDays: 21,
  blackoutDates: [] as string[],
  // Optional. Set in src/content/site.ts when a meeting link exists.
  meetingLink: "",
};

export const AGENCY_SIZES = ["1 to 4", "5 to 10", "11 to 25", "26 to 50", "50 or more"] as const;
export const AMS_OPTIONS = [
  "Applied Epic",
  "HawkSoft",
  "EZLynx",
  "NowCerts",
  "Other",
  "None",
  "Not sure",
] as const;

export type AgencySize = (typeof AGENCY_SIZES)[number];
export type AmsOption = (typeof AMS_OPTIONS)[number];

export const NAV_ITEMS = [
  { label: "Product", href: "/product/" },
  { label: "Packages", href: "/packages/" },
  { label: "Trust", href: "/trust/" },
  { label: "About", href: "/about/" },
] as const;

export const FOOTER_COLUMNS = [
  {
    heading: "Product",
    links: [
      { label: "Product", href: "/product/" },
      { label: "Packages", href: "/packages/" },
      { label: "Trust", href: "/trust/" },
      { label: "Workload check", href: "/workload-check/" },
    ],
  },
  {
    heading: "Company",
    links: [
      { label: "About", href: "/about/" },
      { label: "Contact", href: "/contact/" },
      { label: "Colophon", href: "/colophon/" },
    ],
  },
  {
    heading: "Legal",
    links: [
      { label: "Privacy", href: "/privacy/" },
      { label: "Terms", href: "/terms/" },
      { label: "Unsubscribe", href: "/unsubscribe/" },
    ],
  },
] as const;

export const DISCLAIMER =
  "FlowPoint is an operations service. It is not an insurance carrier, agency, broker or adviser, and nothing on this site is insurance, legal or coverage advice.";

export const FAQ: { q: string; a: string }[] = [
  {
    q: "What is FlowPoint?",
    a: "An operations service for independent commercial insurance brokerages. It triages your inbox, handles routine requests such as certificates, and drafts replies for your team to approve.",
  },
  {
    q: "Is FlowPoint an insurance carrier, agency or adviser?",
    a: "No. We don't write, bind or sell insurance, and we don't give coverage advice. Your licensed staff do.",
  },
  {
    q: "Does it replace our CSRs?",
    a: "No. It takes repeatable inbox work off them. A person approves every outbound message. The design assumption is that your team stays and spends less of the day on repeat requests.",
  },
  {
    q: "Can it tell a client what's covered?",
    a: "No. It can find what a policy document says, show the source, and hand the question to a person. It never states coverage on its own.",
  },
  {
    q: "What happens when it's wrong?",
    a: "A person sees the draft before it goes. That is the point of the sign-off rule. Drafts show their sources so mistakes are easy to catch, and every action is logged.",
  },
  {
    q: "Which systems does it work with?",
    a: "We scope that per agency. Some work needs nothing more than your shared inbox. Writing back to an agency management system depends on the system and the access you have, and we'll tell you what's possible before you pay.",
  },
  {
    q: "How is our data handled?",
    a: "We collect what the work needs and nothing more, and we use it to run your desk. The privacy policy has the details. Ask us anything about security in writing before you sign.",
  },
  {
    q: "What does it cost?",
    a: "The Certificate Desk is $300 per month plus a $1,000 setup. The other packages are scoped on the call because they depend on your inbox and systems.",
  },
  {
    q: "How long does setup take?",
    a: "It depends on your inbox and systems. We'll give you a plan on the call. We don't quote a date before we've seen the work.",
  },
  {
    q: "Can we cancel?",
    a: "{{CONFIRM: cancellation terms, for example month to month after setup}}",
  },
  {
    q: "What is the free workload check?",
    a: "A six-tap estimate of the time your certificate requests take, with the arithmetic shown. It is free, needs no login, and the result arrives by email.",
  },
  {
    q: "Do you work outside the US or with personal lines?",
    a: "Not yet. We work with independent commercial agencies in the US.",
  },
  {
    q: "Who is behind FlowPoint?",
    a: "Jaafar. See the About page.",
  },
];

export const PACKAGES = [
  {
    key: "certificate-desk",
    name: "Certificate Desk",
    tag: "Entry",
    price: PRICING_MODE === "entry-only" ? "$300 per month + $1,000 setup" : "$300 per month + $1,000 setup",
    line: "Certificate requests, handled and approved.",
    includes: [
      "Intake of certificate requests from your inbox",
      "Missing-information chasing",
      "Draft certificate requests and replies for your team to approve",
      "A monthly cap on requests (set during scoping)",
      "An approval log",
    ],
    bestFor: "agencies whose certificates are the loudest part of the inbox.",
  },
  {
    key: "service-inbox",
    name: "Service Inbox",
    tag: "Core",
    price: "Scoped on the call.",
    line: "The whole service inbox, triaged and drafted.",
    includes: [
      "Everything in Certificate Desk",
      "Triage of all service email",
      "Drafted replies for routine requests",
      "Routing and escalation rules",
      "A weekly summary of what came in and what was done",
    ],
    bestFor: "agencies drowning in routine service email.",
  },
  {
    key: "agency-operations",
    name: "Agency Operations",
    tag: "Full",
    price: "Scoped on the call.",
    line: "Knowledge base, client memory and system write-back, under governance.",
    includes: [
      "Everything in Service Inbox",
      "Policy Q&A from your documents with sources",
      "Client memory",
      "Write-back to your agency management system where access allows",
      "Governance settings, audit export and role-based approvals",
    ],
    bestFor: "agencies ready to treat the inbox as a system.",
  },
] as const;

// Every placeholder used on the site. Keep in sync with TODO.md.
export const PLACEHOLDERS: { token: string; todo: string }[] = [
  { token: "{{LAST_NAME}}", todo: "Replace with the owner's legal last name (operator name until the company is registered)." },
  { token: "{{POSTAL_ADDRESS}}", todo: "Add the business postal address used in the footer, legal pages and email footer." },
  { token: "{{LEGAL_UPDATED_DATE}}", todo: "Set the last-updated date on the Privacy policy and Terms of service." },
  { token: "{{FOUNDER_BIO_ONE_SENTENCE}}", todo: "Add one true sentence about Jaafar for the About page." },
  { token: "{{CONFIRM: cancellation terms, for example month to month after setup}}", todo: "Confirm the cancellation terms and replace the FAQ item." },
  { token: "{{CONFIRM: add a statement about whether data is used to train models only after verifying the AI provider's current terms}}", todo: "Verify the AI provider's current terms, then add or remove the data-training statement on /trust." },
  { token: "{{CONFIRM: reply time}}", todo: "Confirm the reply time shown on /contact." },
  { token: "{{CONFIRM: list the AI provider only if it processes visitor data}}", todo: "Confirm whether the AI provider processes visitor data; list it in the privacy policy only if it does." },
  { token: "{{CONFIRM: add the EEA/UK representative and transfer mechanism wording if you intend to market in those regions}}", todo: "Decide whether to market in the EEA/UK; add representative and transfer wording if so." },
  { token: "{{CONFIRM: transfer safeguards}}", todo: "Add the international transfer safeguards used (for example standard contractual clauses)." },
  { token: "{{OTHER_SUBPROCESSORS}}", todo: "List any subprocessors beyond Cloudflare and Resend, or remove the placeholder." },
  { token: "{{RETENTION_PERIOD}}", todo: "Set the booking and contact record retention period in the privacy policy." },
  { token: "{{LIABILITY_CAP}}", todo: "Set the liability cap amount in the terms of service." },
  { token: "{{GOVERNING_STATE}}", todo: "Set the governing-law state in the terms of service." },
  { token: "{{VENUE}}", todo: "Set the exclusive venue (county and state) in the terms of service." },
];

export const PLACEHOLDER_TOKENS = PLACEHOLDERS.map((p) => p.token);

export function fullAddress(): string {
  return `${LEGAL_ENTITY}. ${POSTAL_ADDRESS}.`;
}

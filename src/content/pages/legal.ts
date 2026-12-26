import { TOOL_URL } from "../site.ts";

export type LegalSection = {
  id: string;
  heading: string;
  paragraphs?: string[];
  items?: string[];
};

export type LegalDocument = {
  id: "privacy" | "terms";
  title: string;
  metaTitle: string;
  metaDescription: string;
  sections: LegalSection[];
};

export const PRIVACY_DOC: LegalDocument = {
  id: "privacy",
  title: "Privacy policy",
  metaTitle: "Privacy policy: FlowPoint AI",
  metaDescription:
    "How FlowPoint AI collects, uses, shares and keeps personal information from this website, booking and contact forms, and emails.",
  sections: [
    {
      id: "who-we-are",
      heading: "Who we are",
      paragraphs: [
        'FlowPoint AI ("FlowPoint", "we", "us") is operated by Jaafar Slyman, doing business as FlowPoint AI. Contact: info@flowpoint.sbs.',
      ],
    },
    {
      id: "what-this-covers",
      heading: "What this covers",
      paragraphs: [
        `This policy covers this website, the booking and contact forms, our emails, and the Certificate Workload Check at ${TOOL_URL}. It does not cover services we provide to agencies under a separate agreement; those are governed by that agreement and a separate data processing terms document where applicable.`,
      ],
    },
    {
      id: "what-we-collect",
      heading: "What we collect",
      items: [
        "a) Booking: your name, work email, agency name, agency size, agency management system, an optional note, your time zone and the time you booked.",
        "b) Contact: your name, work email, optional agency name and your message.",
        "c) Workload Check: your email address; your answers (requests per week, minutes each, redo frequency, who handles them, agency management system, agency size, US state and hourly rate); the date and time you gave consent; the version of the consent text you agreed to; and the link token from the link you used to open the check, if that link had one.",
        "d) Email: if you write to us, we keep the correspondence. We record when you opt out.",
        "e) Technical: our hosting provider processes standard request data (such as IP address and user agent) to deliver the site and protect it from abuse. For abuse limits we store a keyed hash of your IP address, not the address itself, for a short period.",
      ],
    },
    {
      id: "what-we-do-not-collect",
      heading: "What we do not collect",
      paragraphs: [
        "We do not use advertising or analytics trackers on this website. We do not set cookies. We use your browser's session storage only to remember your chosen time zone while the tab is open. The Workload Check keeps your answers in memory only while the page is open.",
      ],
    },
    {
      id: "how-we-use-it",
      heading: "How we use it",
      paragraphs: [
        "To schedule and run calls you request; to reply to your messages; to show and email the Workload Check result you asked for; to keep a record of your consent; to tell which outreach link led to a Workload Check (the link token); to follow up about FlowPoint where permitted (you can opt out at any time); to keep the service secure and prevent abuse; to meet legal obligations.",
      ],
    },
    {
      id: "legal-bases",
      heading: "Legal bases (where applicable)",
      paragraphs: [
        "Performing a request you made; our legitimate interests in running a B2B service and securing it; legal obligations; consent where we ask for it.",
      ],
    },
    {
      id: "who-we-share-it-with",
      heading: "Who we share it with",
      paragraphs: [
        "Service providers that help us run the website and send email: Cloudflare (hosting, database, network), Resend (transactional email delivery) and {{OTHER_SUBPROCESSORS}}. {{CONFIRM: list the AI provider only if it processes visitor data}} We do not sell your personal information and we do not share it for cross-context behavioral advertising.",
      ],
    },
    {
      id: "retention",
      heading: "Retention",
      paragraphs: [
        "Booking, contact and Workload Check records: {{RETENTION_PERIOD}}. Opt-out records are kept for as long as needed to honor your request. Abuse-limit hashes: deleted within 24 hours.",
      ],
    },
    {
      id: "your-choices",
      heading: "Your choices",
      paragraphs: [
        "Email us to access, correct or delete your information, or use the unsubscribe page to stop marketing email. We respond within 30 days, or sooner where the law requires. Residents of some US states, the UK and the EEA have additional rights (including access, deletion, correction and objection); contact us to exercise them. {{CONFIRM: add the EEA/UK representative and transfer mechanism wording if you intend to market in those regions}}",
      ],
    },
    {
      id: "marketing-email",
      heading: "Marketing email",
      paragraphs: [
        "We send business email to professionals at independent insurance agencies. Every marketing email identifies FlowPoint, includes our contact details and has a working opt-out. We honor opt-outs promptly and never later than 10 business days.",
      ],
    },
    {
      id: "security",
      heading: "Security",
      paragraphs: [
        "We use encryption in transit, access controls, hashed manage tokens, and rate limiting. No method is perfectly secure, and we can't guarantee absolute security.",
      ],
    },
    {
      id: "children",
      heading: "Children",
      paragraphs: [
        "This site is for business users and is not directed to children under 16. We do not knowingly collect their information.",
      ],
    },
    {
      id: "international-transfers",
      heading: "International transfers",
      paragraphs: [
        "Our providers may process data in the United States and other countries. {{CONFIRM: transfer safeguards}}",
      ],
    },
    {
      id: "changes",
      heading: "Changes",
      paragraphs: [
        "We'll update the date above and, if the change is significant, tell people who have an open booking.",
      ],
    },
    {
      id: "contact",
      heading: "Contact",
      paragraphs: ["info@flowpoint.sbs."],
    },
  ],
};

export const TERMS_DOC: LegalDocument = {
  id: "terms",
  title: "Terms of service",
  metaTitle: "Terms of service: FlowPoint AI",
  metaDescription:
    "The terms that govern use of flowpoint.sbs: what FlowPoint is, bookings, acceptable use, estimates, liability and governing law.",
  sections: [
    {
      id: "agreement",
      heading: "Agreement",
      paragraphs: [
        'By using flowpoint.sbs (the "Site") or booking a call, you agree to these terms. If you don\'t agree, don\'t use the Site. These terms govern the Site. FlowPoint\'s services are provided only under a separate written agreement, which controls if it conflicts with these terms. Until FlowPoint AI is registered as a company, the operator and the contracting party is Jaafar Slyman, doing business as FlowPoint AI; once a company is formed, the written agreement will name it.',
      ],
    },
    {
      id: "who-may-use-it",
      heading: "Who may use it",
      paragraphs: [
        "The Site is for business use by people authorized to represent their agency. You must be at least 18.",
      ],
    },
    {
      id: "what-flowpoint-is",
      heading: "What FlowPoint is",
      paragraphs: [
        "FlowPoint provides operations and customer-service automation for insurance agencies. FlowPoint is not an insurance carrier, agency, broker or adviser. Nothing on the Site is insurance, legal, financial or coverage advice, or an offer to sell insurance. Coverage decisions and communications to insureds are the responsibility of the agency's licensed personnel.",
      ],
    },
    {
      id: "bookings",
      heading: "Bookings",
      paragraphs: [
        "A booking is a request for a call, not a contract for services. We may cancel or reschedule a call and will tell you by email. You may change or cancel with the link in your confirmation. We don't charge for calls.",
      ],
    },
    {
      id: "accurate-information",
      heading: "Accurate information",
      paragraphs: [
        "Give us accurate information. Don't submit information about other people without authority to do so. Don't submit anything that is unlawful, harmful or infringing.",
      ],
    },
    {
      id: "acceptable-use",
      heading: "Acceptable use",
      paragraphs: [
        "Don't probe, scan or attack the Site, bypass rate limits or security, send automated bookings or spam, scrape the Site in a way that harms it, or use it to harass anyone.",
      ],
    },
    {
      id: "estimates-and-information",
      heading: "Estimates and information",
      paragraphs: [
        "The Certificate Workload Check is a free estimate built from the answers you give. It is an illustration, not a guarantee, benchmark, quote or promise of savings, and your number will differ. Site content is general information about our services and may change.",
      ],
    },
    {
      id: "pricing",
      heading: "Pricing",
      paragraphs: [
        "Prices shown on the Site are for the services described and may change. A price becomes binding only when stated in a written agreement we both sign.",
      ],
    },
    {
      id: "intellectual-property",
      heading: "Intellectual property",
      paragraphs: [
        "The Site, its design, text, code and marks belong to FlowPoint or its licensors. You may view and share links to it. You may not copy the Site's text, marks or illustrations without permission. The published design brief at /design.md may be freely used to inform your own work; it grants no rights to our copy, marks or assets.",
      ],
    },
    {
      id: "feedback",
      heading: "Feedback",
      paragraphs: ["If you send us ideas, we may use them without obligation to you."],
    },
    {
      id: "third-party-services",
      heading: "Third-party services",
      paragraphs: [
        "The Site links to and relies on third-party services. We aren't responsible for third-party sites or services.",
      ],
    },
    {
      id: "disclaimers",
      heading: "Disclaimers",
      paragraphs: [
        'The Site is provided "as is" and "as available" without warranties of any kind, express or implied, including merchantability, fitness for a particular purpose and non-infringement, to the fullest extent permitted by law. We don\'t warrant that the Site will be uninterrupted or error-free.',
      ],
    },
    {
      id: "limitation-of-liability",
      heading: "Limitation of liability",
      paragraphs: [
        "To the fullest extent permitted by law, FlowPoint and its owners won't be liable for indirect, incidental, special, consequential or punitive damages, or for lost profits or data, arising from your use of the Site. Our total liability for claims relating to the Site is limited to {{LIABILITY_CAP}}. Nothing here limits liability that can't be limited by law.",
      ],
    },
    {
      id: "indemnity",
      heading: "Indemnity",
      paragraphs: [
        "You'll indemnify us against claims arising from your misuse of the Site or breach of these terms, to the extent permitted by law.",
      ],
    },
    {
      id: "governing-law-and-disputes",
      heading: "Governing law and disputes",
      paragraphs: [
        "These terms are governed by the laws of {{GOVERNING_STATE}}, without regard to conflict-of-law rules. Courts in {{VENUE}} have exclusive jurisdiction, except where the law requires otherwise.",
      ],
    },
    {
      id: "changes",
      heading: "Changes",
      paragraphs: [
        "We may update these terms. The date above shows the current version. Continued use means you accept the update.",
      ],
    },
    {
      id: "contact",
      heading: "Contact",
      paragraphs: ["info@flowpoint.sbs."],
    },
  ],
};

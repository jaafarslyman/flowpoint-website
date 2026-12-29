// FlowPoint desk interface: reusable HTML screens built for static renders.
// All names, policies and messages are invented sample data.

export type ScreenKind = "inbox" | "draft" | "certificate" | "memory" | "activity" | "route" | "approved";
export type ScreenFrame = "phone" | "laptop" | "card";

const mark = `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke="#f3efe7" stroke-width="2.2"/><path d="M8 12h8" stroke="#ff4b1f" stroke-width="2.2" stroke-linecap="round"/></svg>`;

const tag = `<span class="screen__tag">Sample data</span>`;

function bar(title: string, active: string, phone = false): string {
  const nav = phone
    ? ""
    : `<div class="screen__nav"><span class="${active === "inbox" ? "on" : ""}">Inbox</span><span class="${active === "draft" ? "on" : ""}">Drafts</span><span class="${active === "certificate" ? "on" : ""}">Requests</span><span class="${active === "memory" ? "on" : ""}">Clients</span><span class="${active === "activity" ? "on" : ""}">Log</span></div>`;
  return `<div class="screen__bar"><span class="screen__brand">${mark}FlowPoint <span style="font-family:'JetBrains Mono',monospace;font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#b9b4a6;margin-left:2px">desk</span></span>${nav}${tag}</div>`;
}

function rail(active: ScreenKind): string {
  const items: [ScreenKind, string, string][] = [
    ["inbox", "Inbox", "4"],
    ["draft", "Drafts", "1"],
    ["certificate", "Requests", "2"],
    ["memory", "Clients", ""],
    ["activity", "Activity", ""],
  ];
  return `<div class="screen__rail">${items
    .map(([k, label, n]) => `<span class="${k === active ? "on" : ""}">${label}${n ? `<em>${n}</em>` : ""}</span>`)
    .join("")}</div>`;
}

function inboxBody(): string {
  const rows = [
    {
      a: "HB",
      from: "Harbor Point Builders",
      sub: "Certificate request — rooftop unit replacement, 44 Mill Road",
      time: "4:45 PM",
      tags: ["Certificate", "New request"],
      sel: true,
      ink: true,
    },
    {
      a: "LM",
      from: "Loomis Fabrication",
      sub: "Can you add us as additional insured on the general liability policy?",
      time: "3:12 PM",
      tags: ["Coverage question", "Needs review"],
      sel: false,
      ink: false,
    },
    {
      a: "CS",
      from: "Cedar & Stone Joinery",
      sub: "Renewal certificate for the Riverside lease — same limits as last year",
      time: "1:38 PM",
      tags: ["Certificate", "Draft ready"],
      sel: false,
      ink: false,
    },
    {
      a: "KW",
      from: "Kestrel Roofing",
      sub: "Please resend the auto certificate with the correct mailing address",
      time: "11:05 AM",
      tags: ["Certificate", "Missing info"],
      sel: false,
      ink: false,
    },
  ];
  return `<div class="screen__main">
    <div class="screen__head"><h3>Service inbox</h3><span class="screen__meta">Tuesday, 4:45 PM · 4 open</span></div>
    <div class="inbox-list">
      ${rows
        .map(
          (r) => `<div class="inbox-row screen__card ${r.sel ? "sel" : ""}">
            <span class="inbox-avatar">${r.a}</span>
            <div><div class="inbox-from">${r.from}</div><div class="inbox-sub">${r.sub}</div>
            <div class="badges">${r.tags.map((t, i) => `<span class="badge ${i === 0 ? "badge--ink" : r.ink ? "badge--green" : ""}">${t}</span>`).join("")}</div></div>
            <span class="inbox-time">${r.time}</span>
          </div>`
        )
        .join("")}
    </div>
  </div>`;
}

function draftBody(): string {
  return `<div class="screen__main">
    <div class="screen__head"><h3>Draft reply</h3><span class="screen__meta">Alder &amp; Finch Insurance · Sample data</span></div>
    <div class="draft screen__card">
      <div class="draft-head">
        <div class="draft-to">To <strong>Harbor Point Builders</strong> · Re: Certificate request — 44 Mill Road</div>
        <span class="badge badge--warn"><span class="dot" style="background:#c98a2b;margin-right:6px"></span>Waiting for approval</span>
      </div>
      <div class="draft-body">
        <p>Hello,</p>
        <p>Thank you for the request. We can add Harbor Point Builders as an additional insured for the rooftop unit replacement at 44 Mill Road, as your contract requires<span class="cite">1</span>. The certificate will list Northgate Mechanical LLC as the insured and show the general liability limits of $1,000,000 each occurrence and $2,000,000 general aggregate<span class="cite">2</span>.</p>
        <p>The auto liability limit is $1,000,000. Workers' compensation coverage is statutory. Please confirm that these limits meet the contract before we issue the certificate.</p>
        <p>Regards,<br>Dana W. · Alder &amp; Finch Insurance</p>
      </div>
      <div class="sources">
        <div class="sources__title">Sources used in this draft</div>
        <div class="source"><span class="source__n">1</span><div><div class="source__doc">Harbor Point Builders — Contract, Rooftop Unit Replacement</div><div class="source__passage">Passage: “Contractor shall name the Owner as an additional insured on its general liability certificate.” (p. 4, § 7.2)</div></div></div>
        <div class="source"><span class="source__n">2</span><div><div class="source__doc">Northgate Mechanical — General Liability Policy, summary page</div><div class="source__passage">Passage: “Each occurrence limit $1,000,000; general aggregate $2,000,000.” (Declarations, item 3)</div></div></div>
      </div>
      <div class="draft-actions">
        <span class="grow"><span class="dot"></span>2 claims checked against 2 sources</span>
        <span class="btn-s btn-s--ghost">Edit draft</span>
        <span class="btn-s btn-s--ink">Approve</span>
      </div>
    </div>
  </div>`;
}

function certificateBody(): string {
  return `<div class="screen__main">
    <div class="screen__head"><h3>Certificate request</h3><span class="screen__meta">From Harbor Point Builders · 4:45 PM</span></div>
    <div class="cert">
      <dl class="cert-fields screen__card" style="margin:0">
        <div class="cert-field"><dt>Holder</dt><dd>Harbor Point Builders<small>Extracted from the request email</small></dd></div>
        <div class="cert-field"><dt>Certificate type</dt><dd>Certificate of Insurance<small>ACORD 25 form</small></dd></div>
        <div class="cert-field"><dt>Insured</dt><dd>Northgate Mechanical LLC<small>Named insured on the policy</small></dd></div>
        <div class="cert-field cert-field--confirm"><dt>Limits to confirm</dt><dd>General liability $1M / $2M · Auto $1M · Workers' comp statutory<small>Check these against the contract before issue</small></dd></div>
        <div class="cert-field"><dt>Project</dt><dd>Rooftop unit replacement, 44 Mill Road<small>Contract dated 2 June</small></dd></div>
      </dl>
      <div class="cert-side">
        <div class="cert-doc">
          <div class="cert-doc__k">Source document</div>
          <div class="cert-doc__t">Rooftop Unit Replacement</div>
          <div class="cert-doc__line"></div>
          <div class="cert-doc__line short"></div>
          <div class="cert-doc__line"></div>
          <div class="cert-doc__line short"></div>
          <span class="cert-doc__ok">✓ Additional insured clause found · p. 4</span>
        </div>
        <div class="cert-doc">
          <div class="cert-doc__k">Policy on file</div>
          <div class="cert-doc__t" style="font-size:20px">Northgate Mechanical</div>
          <div class="cert-doc__line"></div>
          <div class="cert-doc__line short"></div>
          <div class="memory-tags"><span class="badge">GL $1M / $2M</span><span class="badge">Auto $1M</span><span class="badge">WC statutory</span></div>
        </div>
      </div>
    </div>
  </div>`;
}

function memoryBody(): string {
  return `<div class="screen__main">
    <div class="screen__head"><h3>Client memory</h3><span class="screen__meta">Northgate Mechanical · Commercial account</span></div>
    <div class="memory">
      <div class="memory-note screen__card"><div class="memory-k">Preferred contact</div><div class="memory-v">Dana at Northgate Mechanical · email, mornings. Copies to the broker of record on every certificate.</div></div>
      <div class="memory-note screen__card"><div class="memory-k">Standing instructions</div><div class="memory-v">Issue ACORD 25 certificates only. List limits in the covering email. Never state coverage without checking the policy and the contract.</div></div>
      <div class="memory-note screen__card"><div class="memory-k">Recurring certificate holders</div><div class="memory-v">Harbor Point Builders · Loomis Fabrication · Riverside Property Group</div>
      <div class="memory-tags"><span class="badge badge--ink">Certificate</span><span class="badge">Rooftop &amp; HVAC</span><span class="badge">Renewal in March</span><span class="badge badge--green">Memory saved</span></div></div>
      <div class="memory-note screen__card"><div class="memory-k">Last updated</div><div class="memory-v">Dana W. · Alder &amp; Finch Insurance · 4:52 PM today</div></div>
    </div>
  </div>`;
}

function activityBody(): string {
  const rows: [string, string, string, string, string, boolean][] = [
    ["4:45 PM", "↓", "Request received", "Email from Harbor Point Builders: certificate request, 44 Mill Road", "FlowPoint", false],
    ["4:46 PM", "✓", "Read and extracted", "Holder, certificate type, insured, project and limits pulled from the email", "FlowPoint", false],
    ["4:52 PM", "✓", "Draft prepared", "Reply drafted with 2 sources: contract § 7.2 and policy declarations", "FlowPoint", false],
    ["4:53 PM", "✓", "Approved by a person", "Dana W. reviewed the draft and clicked Approve", "Dana W.", true],
    ["4:53 PM", "→", "Added to send queue", "Reply queued for Dana W. to send from the agency mailbox", "FlowPoint", false],
  ];
  return `<div class="screen__main">
    <div class="screen__head"><h3>Activity log</h3><span class="screen__meta">Every step recorded · newest last</span></div>
    <div class="log screen__card">
      ${rows
        .map(
          ([time, ico, what, detail, who, done]) => `<div class="log-row"><span class="log-time">${time}</span><span class="log-ico ${done ? "log-ico--done" : ""}" style="background:${done ? "#2f6f62" : "#f3efe7"};color:${done ? "#fbf9f4" : "#0a0b0d"}">${ico}</span><div><div class="log-what">${what}</div><div class="log-detail">${detail}</div></div><span class="log-who">${who}</span></div>`
        )
        .join("")}
    </div>
  </div>`;
}

function routeBody(): string {
  return `<div class="screen__main">
    <div class="screen__head"><h3>Coverage question</h3><span class="screen__meta">From Loomis Fabrication · 3:12 PM</span></div>
    <div class="screen__card" style="padding:18px 20px">
      <p style="margin:0 0 12px;font-size:15px;line-height:1.5">“Can you add us as additional insured on the general liability policy?”</p>
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px">
        <span class="badge badge--warn">Needs a person</span>
        <span class="badge">Not answered by FlowPoint</span>
      </div>
      <p style="margin:0 0 10px;font-size:13px;color:#5a5648">Routed to a licensed person, with the relevant pages attached.</p>
      <div style="border-top:1px solid #e4dfd2;padding-top:10px;font-size:13px">
        <div style="font-weight:600;margin-bottom:4px">Attached for review</div>
        <div>General liability policy, Declarations p. 1</div>
        <div>Additional insured endorsement, p. 1</div>
      </div>
    </div>
  </div>`;
}

function approvedBody(): string {
  return `<div class="screen__main">
    <div class="screen__head"><h3>Approved draft</h3><span class="screen__meta">Dana W. · 4:53 PM</span></div>
    <div class="screen__card" style="padding:18px 20px;position:relative">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
        <span class="badge badge--green">Approved by a person</span>
        <span class="badge">2 sources cited</span>
      </div>
      <p style="margin:0 0 14px;padding-right:170px;font-size:14px;line-height:1.55">“Thank you for the request. We can add Harbor Point Builders as an additional insured …”</p>
      <div style="position:absolute;right:16px;top:44px;transform:rotate(-8deg);border:3px solid #b3401f;color:#b3401f;border-radius:6px;padding:4px 12px;font-family:'Instrument Serif',Georgia,serif;font-size:22px;letter-spacing:2px;opacity:.85">APPROVED</div>
    </div>
    <div class="screen__card" style="padding:14px 20px;margin-top:12px">
      <div style="font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#5a5648;margin-bottom:8px">Activity log</div>
      <div style="font-size:13px;line-height:1.7">4:45 PM · Request received<br>4:52 PM · Draft prepared with 2 sources<br>4:53 PM · Approved by Dana W. · queued</div>
    </div>
  </div>`;
}

const bodies: Record<ScreenKind, (phone: boolean) => string> = {
  inbox: () => inboxBody(),
  draft: () => draftBody(),
  certificate: () => certificateBody(),
  memory: () => memoryBody(),
  activity: () => activityBody(),
  route: () => routeBody(),
  approved: () => approvedBody(),
};

export function screenMarkup(kind: ScreenKind, frame: ScreenFrame = "card"): string {
  const phone = frame === "phone";
  const active: ScreenKind = kind;
  return `<div class="screen">${bar(kind, active, phone)}<div class="screen__body">${phone ? "" : rail(active)}${bodies[kind](phone)}</div></div>`;
}

// Device frame geometry, in CSS pixels. The chrome is drawn as SVG paths; the screen is
// an HTML layer placed on the SVG screen well.
const LAPTOP_W = 1000;
const LAPTOP_LID_X = 70;
const LAPTOP_LID_W = 860;
const LAPTOP_LID_TOP = 10;
const LAPTOP_SCREEN_X = 84;
const LAPTOP_SCREEN_W = 832;
const LAPTOP_SCREEN_TOP = 44;
const PHONE_W = 400;
const PHONE_BEZEL = 14;
const PHONE_SCREEN_W = PHONE_W - PHONE_BEZEL * 2;
const PHONE_STATUS_H = 40;

export interface FrameOptions {
  /** Phone screen height in CSS px. Omit to use the default 800px frame. */
  screenHeight?: number;
}

function reflection(id: string): string {
  return `<svg class="screen-reflection" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="0.10"/><stop offset="0.35" stop-color="#ffffff" stop-opacity="0.02"/><stop offset="0.6" stop-color="#ffffff" stop-opacity="0"/></linearGradient></defs><rect x="0" y="0" width="100" height="100" fill="url(#${id})"/></svg>`;
}

function laptopFrame(screen: string, tall: boolean): string {
  const screenH = tall ? 620 : 520;
  const lidH = LAPTOP_SCREEN_TOP - LAPTOP_LID_TOP + screenH + 14;
  const baseTop = LAPTOP_LID_TOP + lidH;
  const total = baseTop + 26;
  const svg = `<svg class="frame-svg" viewBox="0 0 ${LAPTOP_W} ${total}" aria-hidden="true"><defs><linearGradient id="fp-lid-l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#24272d"/><stop offset="1" stop-color="#101216"/></linearGradient><linearGradient id="fp-base-l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3d42"/><stop offset="0.55" stop-color="#23252a"/><stop offset="1" stop-color="#14161a"/></linearGradient></defs><rect x="${LAPTOP_LID_X}" y="${LAPTOP_LID_TOP}" width="${LAPTOP_LID_W}" height="${lidH}" rx="22" fill="url(#fp-lid-l)" stroke="rgba(243,239,231,0.10)" stroke-width="1"/><circle cx="500" cy="27" r="3.4" fill="#2c2e33"/><path d="M96 ${baseTop} H904 L1000 ${baseTop + 18} Q1000 ${baseTop + 26} 986 ${baseTop + 26} H14 Q0 ${baseTop + 26} 0 ${baseTop + 18} Z" fill="url(#fp-base-l)"/><rect x="430" y="${baseTop - 1}" width="140" height="13" rx="6.5" fill="#1a1c20"/></svg>`;
  return `<div class="frame frame--laptop${tall ? " frame--tall" : ""}">${svg}<div class="frame-screen" style="left:${LAPTOP_SCREEN_X}px;top:${LAPTOP_SCREEN_TOP}px;width:${LAPTOP_SCREEN_W}px;height:${screenH}px">${screen}${reflection("refl-l")}</div></div>`;
}

function phoneFrame(screen: string, screenHeight: number): string {
  const screenH = screenHeight;
  const total = screenH + PHONE_BEZEL * 2;
  const notchY = PHONE_BEZEL + 10;
  const svg = `<svg class="frame-svg" viewBox="0 0 ${PHONE_W} ${total}" aria-hidden="true"><defs><linearGradient id="fp-phone-b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a2d33"/><stop offset="0.5" stop-color="#171a1e"/><stop offset="1" stop-color="#0f1114"/></linearGradient></defs><rect x="0.5" y="0.5" width="${PHONE_W - 1}" height="${total - 1}" rx="56" fill="url(#fp-phone-b)" stroke="rgba(243,239,231,0.12)" stroke-width="1"/><rect x="${PHONE_BEZEL}" y="${PHONE_BEZEL}" width="${PHONE_SCREEN_W}" height="${screenH}" rx="44" fill="#fbf9f4"/><rect x="396" y="132" width="4" height="52" rx="2" fill="#33363d"/><rect x="0" y="112" width="4" height="38" rx="2" fill="#33363d"/><rect x="0" y="158" width="4" height="38" rx="2" fill="#33363d"/></svg>`;
  const notch = `<svg class="frame-notch" viewBox="0 0 ${PHONE_W} ${total}" aria-hidden="true"><rect x="${PHONE_W / 2 - 42}" y="${notchY}" width="84" height="22" rx="11" fill="#0a0b0d"/></svg>`;
  return `<div class="frame frame--phone is-phone">${svg}<div class="frame-screen" style="left:${PHONE_BEZEL}px;top:${PHONE_BEZEL}px;width:${PHONE_SCREEN_W}px;height:${screenH}px;padding-top:${PHONE_STATUS_H}px">${screen}${reflection("refl-p")}</div>${notch}</div>`;
}

export function framedMarkup(kind: ScreenKind, frame: ScreenFrame, opts: FrameOptions = {}): string {
  const screen = screenMarkup(kind, frame);
  if (frame === "laptop") return laptopFrame(screen, kind === "draft");
  if (frame === "phone") return phoneFrame(screen, opts.screenHeight ?? 800);
  // Card frames follow their content, so no row is cut and no blank area shows.
  const h = opts.screenHeight ? ` style="--card-h:${opts.screenHeight}px"` : "";
  return `<div class="frame frame--card"${h}>${screen}</div>`;
}

/** Hero: the laptop and the phone on the studio sweep, composited into one picture. */
export function heroMarkup(phoneScreenHeight = 800): string {
  return `<div class="hero-shot"><div class="hero-shot-lap">${framedMarkup("inbox", "laptop")}</div><div class="hero-shot-phone">${framedMarkup("draft", "phone", { screenHeight: phoneScreenHeight })}</div></div>`;
}

export const screenAlt: Record<ScreenKind, string> = {
  inbox:
    "FlowPoint desk service inbox with four open certificate and coverage request emails, one from Harbor Point Builders selected. Sample data.",
  draft:
    "FlowPoint desk draft reply to a certificate request, with two numbered source citations to a contract passage and a policy passage, and an Approve button. Sample data.",
  certificate:
    "FlowPoint desk certificate request card showing extracted fields: holder Harbor Point Builders, certificate type Certificate of Insurance, insured Northgate Mechanical LLC, limits to confirm, and project address. Sample data.",
  memory:
    "FlowPoint desk client memory panel for Northgate Mechanical with preferred contact, standing instructions and recurring certificate holders. Sample data.",
  activity:
    "FlowPoint desk activity log showing a request received, fields extracted, draft prepared, approved by a person and added to the send queue. Sample data.",
  route:
    "FlowPoint desk coverage question from Loomis Fabrication, marked needs a person, routed to a licensed person with the policy pages attached. Sample data.",
  approved:
    "FlowPoint desk approved draft signed off by Dana W., with the activity log recording the request, the draft and the approval. Sample data.",
};

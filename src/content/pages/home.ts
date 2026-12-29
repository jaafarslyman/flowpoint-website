export const HOME_COPY = {
  meta: {
    title: "FlowPoint AI: the inbox desk for commercial brokerages",
    description:
      "FlowPoint reads, chases, drafts and routes your service inbox. Your people approve every message. Nothing goes out unsigned.",
  },
  hero: {
    h1: "Commercial insurance runs on email. FlowPoint runs the inbox.",
    sub: "FlowPoint reads, chases, drafts and routes your service inbox. Your people approve every message.",
    primaryCta: "Book a call",
    secondaryCta: "Measure your workload (free)",
    note: "30 minutes. No slides.",
  },
  how: {
    heading: "How it works.",
    sub: "One request, four moves, one human sign-off.",
    items: [
      { name: "Reads", text: "Every request is sorted and read, attachments included." },
      { name: "Chases", text: "Missing holder, job or wording: it asks in your voice." },
      { name: "Drafts", text: "Replies come from your documents, with sources shown." },
      { name: "Routes", text: "Coverage questions and claims go to a person, with context." },
      { name: "Approved", text: "A person approves the draft, and the log records every step." },
    ],
  },
  desk: {
    heading: "Try the desk.",
    sub: "Three sample requests, run the way FlowPoint behaves.",
    footer: "Scripted demo. Real deployments are configured to your agency's documents and rules.",
    presets: [
      {
        id: "clean-request",
        label: "Clean request",
        inbound:
          "Hi, can you send a certificate for Harbor Point Builders on the Northgate account? Standard wording. Thanks.",
        steps: [
          { label: "Classified", value: "certificate request" },
          { label: "Holder", value: "Harbor Point Builders" },
          { label: "Policy", value: "Northgate Mechanical — matched" },
          { label: "Draft", value: "Ready" },
        ],
        status: "Waiting for approval",
        approveLabel: "Approve",
        approvedStatus: "Sent by your agency.",
        note: "",
        reply: null,
        replyNote: "",
      },
      {
        id: "missing-information",
        label: "Missing information",
        inbound: "Need a cert for the new job ASAP.",
        steps: [
          { label: "Classified", value: "certificate request" },
          { label: "Missing", value: "holder, job description" },
          { label: "Action", value: "asked the sender for both" },
        ],
        status: "Waiting on sender",
        approveLabel: "Approve",
        approvedStatus: "Sent by your agency.",
        note: "FlowPoint asked for the holder and the job description in two lines, in your agency's voice.",
        reply:
          "Harbor Point Builders, 14 Harbor Street, job is a rooftop unit replacement. Standard wording is fine.",
        replyNote: "Sender replied: holder and job description received. Draft ready.",
        replySteps: [
          { label: "Holder", value: "Harbor Point Builders" },
          { label: "Job", value: "rooftop unit replacement" },
          { label: "Draft", value: "Ready" },
        ],
        replyStatus: "Draft ready",
      },
      {
        id: "coverage-question",
        label: "Coverage question",
        inbound: "Does our policy cover the rented scaffolding if it's damaged on site?",
        steps: [
          { label: "Classified", value: "coverage question" },
          { label: "Action", value: "not answered" },
          { label: "Routed", value: "to a licensed person, with the relevant policy sections attached" },
        ],
        status: "Needs a person",
        approveLabel: "",
        approvedStatus: "",
        note: "FlowPoint doesn't answer coverage questions. It finds the pages and hands them over.",
        reply: null,
        replyNote: "",
      },
    ],
  },
  packages: {
    heading: "Packages.",
    sub: "Start with the work that hurts most.",
    note: "What's included is confirmed in writing before you pay.",
    cta: "Book a call",
  },
  signoff: {
    statement: "FlowPoint never states coverage on its own.",
    bullets: [
      "A person approves every outbound message.",
      "Every answer shows its source.",
      "Coverage questions go to your licensed staff.",
    ],
    link: "Read the sign-off rule",
  },
  strip: {
    text: "Wonder what your certificate workload costs? The free check shows the arithmetic.",
    cta: "Measure your workload",
  },
  book: {
    heading: "Book a call.",
    sub: "Thirty minutes. We look at your inbox, and you decide.",
  },
  faq: {
    heading: "Questions.",
    link: "All questions",
  },
} as const;
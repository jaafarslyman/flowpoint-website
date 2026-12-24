export const TRUST_COPY = {
  meta: {
    title: "The sign-off rule: FlowPoint AI",
    description:
      "A person approves every outbound message. Coverage stays a human decision. Every answer shows its source. Everything is logged. You can pause it.",
  },
  h1: "The sign-off rule.",
  lede: "FlowPoint never states coverage on its own.",
  rules: [
    {
      number: "1",
      statement: "A person approves every outbound message.",
      text: "Drafts wait for your team. Nothing is sent until someone at your agency says so.",
    },
    {
      number: "2",
      statement: "Coverage is a human decision.",
      text: "FlowPoint can find the policy language and put it in front of you. It does not interpret it for your client.",
    },
    {
      number: "3",
      statement: "Every answer shows its source.",
      text: "Each statement in a draft points to the document and passage it came from. If there's no source, there's no statement.",
    },
    {
      number: "4",
      statement: "Everything is logged.",
      text: "What was read, what was drafted, who approved, what was sent, and when.",
    },
    {
      number: "5",
      statement: "You can pause it.",
      text: "One switch. Work goes back to your team's normal process.",
    },
    {
      number: "6",
      statement: "Responsibility stays with your licensed staff.",
      text: "As it does today. FlowPoint is a tool your agency uses; it is not a substitute for professional judgment.",
    },
  ],
  data: {
    heading: "Your data",
    text: "We collect what the work needs and nothing more. Your agency's documents and email are used to run your desk. {{CONFIRM: add a statement about whether data is used to train models only after verifying the AI provider's current terms}}",
    link: "Privacy policy",
  },
  wontClaim: {
    heading: "What we won't claim",
    text: "We don't claim certifications we don't hold. We don't publish numbers we haven't earned. If you ask about security practices, we'll answer in writing before you sign anything.",
  },
  cta: "Book a call",
} as const;

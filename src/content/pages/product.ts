export const PRODUCT_COPY = {
  meta: {
    title: "How FlowPoint works: FlowPoint AI",
    description:
      "FlowPoint sits between your inbox and your people. It reads, chases, drafts and routes. Your people decide. Nothing goes out unsigned.",
  },
  h1: "How FlowPoint works.",
  intro: "It reads, chases, drafts and routes. Your people do the deciding.",
  sections: [
    {
      id: "what-comes-in",
      heading: "What comes in",
      body: "Email and attachments arrive in a shared inbox you already use. FlowPoint joins it; it does not replace it.",
    },
    {
      id: "what-it-does",
      heading: "What it does",
      items: [
        {
          name: "Reads",
          text: "Classification into request types, extraction of holder, insured, policy references, dates and job details; attachment text read where possible.",
        },
        {
          name: "Chases",
          text: "A missing-information checklist per request type; polite, short follow-ups in your agency's voice; follow-up timers that you set.",
        },
        {
          name: "Drafts",
          text: "Replies and certificate request packets built from the policy on file and your agency's own documents; each statement links to its source passage.",
        },
        {
          name: "Routes",
          text: "Rules decide who sees what: coverage questions, claims, cancellations, anything with a legal or financial edge go to a named person with context.",
        },
      ],
    },
    {
      id: "what-it-remembers",
      heading: "What it remembers",
      body: "Client memory means notes your team would want next time: preferred contact, standing instructions, recurring certificate holders. Your team can see, edit and delete every note.",
    },
    {
      id: "what-it-logs",
      heading: "What it logs",
      body: "Every read, draft, approval and send is recorded with who approved it and when. You can export the log.",
    },
    {
      id: "what-it-does-not-do",
      heading: "What it does not do",
      body: "It does not state coverage. It does not bind, quote or change policies. It does not send anything without approval. It does not talk to your clients as a person; messages it sends are marked as sent by your agency after a human approves.",
    },
  ],
  story: {
    heading: "4:45 p.m.",
    sub: "One request, start to finish. Sample scenario. Fictional names.",
    beats: [
      "4:45 p.m. A contractor emails: the job site won't admit his crew without a certificate. He needs it by five.",
      "4:46 p.m. FlowPoint reads it. Holder found. Job found. Missing: the additional insured wording.",
      "4:47 p.m. It asks the contractor for the clause, in two lines, in your agency's voice.",
      "4:52 p.m. The clause arrives. FlowPoint matches the policy and drafts the request and the reply. Sources attached.",
      "4:53 p.m. A person reads it, changes one word, and approves. The stamp lands.",
    ],
    closing: "The work moves. The sign-off stays human.",
  },
  closing: {
    packages: "See the packages",
    book: "Book a call",
  },
} as const;

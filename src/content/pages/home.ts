export const HOME_COPY = {
  meta: {
    title: "FlowPoint AI: the inbox desk for commercial brokerages",
    description:
      "FlowPoint runs the inbox for independent commercial insurance brokerages. It reads, chases, drafts and routes. Your people approve. Nothing goes out unsigned.",
  },
  hero: {
    eyebrow: "FLOWPOINT AI / FOR INDEPENDENT COMMERCIAL BROKERAGES",
    h1: "Commercial insurance runs on email. FlowPoint runs the inbox.",
    sub: "It reads the request, chases what's missing, drafts the reply, and routes the hard ones. Your people approve. Nothing goes out unsigned.",
    primaryCta: "Measure your workload (free)",
    secondaryCta: "Book a call",
    microline: "Six taps. No login. The number arrives by email.",
  },
  problem: {
    number: "01",
    heading: "The inbox is the operation.",
    body: "Every agency has a hidden department, and it is the inbox. Certificate requests. Policy questions. Documents someone forgot to attach. Each one is small. Together they are the job, and they land on the people you hired to do something else.",
    pull: "The work is repetitive. The stakes are not.",
  },
  verbs: {
    number: "02",
    heading: "Four verbs. All of them boring. That's the point.",
    items: [
      {
        name: "Reads",
        text: "Every inbound request is sorted: certificate, endorsement, claim, billing, coverage question, other. Attachments and forwarded chains included.",
      },
      {
        name: "Chases",
        text: "If the holder, the job description or the required wording is missing, FlowPoint asks for it, in your agency's voice, before anyone on your team has to.",
      },
      {
        name: "Drafts",
        text: "Replies are written from your agency's own documents and the policy on file. Every draft shows where its answer came from.",
      },
      {
        name: "Routes",
        text: "Coverage questions, claims and anything unusual go to a person, with the context attached.",
      },
    ],
    closer: "Your people approve. Nothing goes out unsigned.",
  },
  story: {
    number: "03",
    heading: "4:45 p.m.",
    sub: "One request, start to finish.",
    label: "Sample scenario. Fictional names.",
    beats: [
      {
        time: "4:45 p.m.",
        kicker: "The request",
        text: "A contractor emails: the job site won't admit his crew without a certificate. He needs it by five.",
      },
      {
        time: "4:46 p.m.",
        kicker: "The read",
        text: "FlowPoint reads the request. Holder found. Job description found. Missing: the additional insured wording from the contract.",
      },
      {
        time: "4:47 p.m.",
        kicker: "The ask",
        text: "It asks the contractor for the clause, in two lines, using your agency's tone. It flags the request as urgent for your desk.",
      },
      {
        time: "4:52 p.m.",
        kicker: "The draft",
        text: "The clause arrives. FlowPoint matches it to the policy on file and drafts the certificate request and the reply. Sources attached.",
      },
      {
        time: "4:53 p.m.",
        kicker: "The sign-off",
        text: "A person at your agency reads it, changes one word, and approves. The stamp lands.",
      },
    ],
    closing: "The work moves. The sign-off stays human.",
    fictional: "R. Alvarez, Northgate Mechanical (contractor) and Harbor Point Builders (holder) are fictional names used for this sample.",
  },
  desk: {
    number: "04",
    heading: "Try the desk.",
    sub: "Three sample requests. Scripted, fictional, and exactly how it behaves.",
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
    number: "05",
    heading: "Start with one desk. Grow into the rest.",
    linkLabel: "See the packages",
  },
  signoff: {
    number: "06",
    heading: "FlowPoint never states coverage on its own.",
    body: "That is not a feature. It is the design.",
    link: "Read the rule",
  },
  measure: {
    number: "07",
    heading: "Find out what your inbox costs.",
    body: "Answer six questions about your certificate workload. You'll get a number, with the arithmetic shown, by email. It's an estimate of time spent, not a promise of savings.",
    cta: "Get the full check (free)",
    estimateLabel: "Estimate. Your number will differ.",
  },
  howWeWork: {
    number: "08",
    heading: "How a deployment goes.",
    steps: [
      {
        name: "Scope",
        text: "We look at your inbox and systems and tell you what's worth automating, and what isn't.",
      },
      {
        name: "Configure",
        text: "We load your documents, your rules and your tone.",
      },
      {
        name: "Shadow",
        text: "FlowPoint drafts. Your team compares. Nothing is sent without approval.",
      },
      {
        name: "Go live",
        text: "Approved workflows run. Everything is logged. You can pause it at any time.",
      },
    ],
    note: "No durations are quoted here, on purpose. We don't know your inbox yet.",
  },
  builtFor: {
    number: "09",
    heading: "Built for / Not for",
    built: [
      "Independent commercial brokerages in the US.",
      "Teams of roughly 5 to 25 people.",
      "Desks that spend real hours on certificates and routine service email.",
    ],
    notFor: [
      "Captive agencies.",
      "Personal-lines-only agencies.",
      "Medicare and life.",
      "Large national carriers.",
      "Anyone looking for a tool that gives coverage advice.",
    ],
  },
  faq: {
    number: "10",
    heading: "Fair questions.",
    link: "All questions",
  },
  finalCta: {
    heading: "Find out what your inbox costs.",
    primary: "Measure your workload (free)",
    secondary: "Book a call",
    microline: "Thirty minutes. No slides.",
  },
} as const;

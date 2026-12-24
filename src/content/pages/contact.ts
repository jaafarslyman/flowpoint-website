export const CONTACT_COPY = {
  meta: {
    title: "Contact FlowPoint AI",
    description: "Write to FlowPoint. A person reads every message. Replies come from info@flowpoint.sbs, usually within one business day.",
  },
  h1: "Write to us.",
  sub: "A person reads every message. Replies come from info@flowpoint.sbs, usually within one business day. {{CONFIRM: reply time}}",
  fields: {
    name: "Name",
    email: "Work email",
    agency: "Agency (optional)",
    message: "Message",
  },
  consent: "By sending this you agree we may reply to you. See the privacy policy.",
  button: "Send message",
  success: "Sent. You'll hear from us at {email}.",
  error: "That didn't send. Nothing was lost on our side, but please email info@flowpoint.sbs.",
  errors: {
    name: "Enter your name.",
    email: "Enter a work email we can reply to.",
    message: "Write a message first.",
  },
} as const;

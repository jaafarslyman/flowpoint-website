export const UNSUBSCRIBE_COPY = {
  meta: {
    title: "Unsubscribe from FlowPoint emails",
    description: "Enter the address you want removed. We stop sending you marketing email.",
  },
  h1: "Stop emails from FlowPoint.",
  body: "Enter the address you want removed. We'll stop sending you marketing email. We process opt-outs promptly and never later than 10 business days.",
  label: "Email address",
  button: "Unsubscribe",
  success: "Done. {email} is on our do-not-contact list.",
  error: "We couldn't process that. Email info@flowpoint.sbs and we'll remove you by hand.",
  invalid: "Enter the email address you want removed.",
  note: "Booking confirmations and replies to messages you sent us are not marketing and may still arrive.",
} as const;

export const NOT_FOUND_COPY = {
  meta: {
    title: "Page not found: FlowPoint AI",
    description: "That page isn't on the desk. Try the home page, or press / to search.",
  },
  h1: "That page isn't on the desk.",
  body: "It may have moved, or the link is wrong. Try the home page, or press / to search.",
  links: [
    { label: "Home", href: "/" },
    { label: "Book a call", href: "/book/" },
    { label: "Contact", href: "/contact/" },
  ],
} as const;


// All page copy and data in one place. Edit text here, not in components.
// Source of truth for the words: docs/product/design/preview/landing.html,
// moved here verbatim EXCEPT where a claim is not true yet (see below).
//
// NEEDS_OWNER (nothing below ships as a live claim until the owner decides)
// ---------------------------------------------------------------------------
// The audit engine, connectors and importers do not exist yet (BRIEF.md §6
// "Gate for E", DESIGN_SPEC.md §5, AGENTS.md "no invented claims").
//
// 1. VENDOR STRIP REMOVED. The preview names Intercom Fin, Decagon, Sierra and
//    Zendesk. No importer exists, so the strip is gated behind
//    `vendorsWithImporters` (empty). Add a vendor name only after its importer
//    is built and tested; the strip then renders by itself.
// 2. CLAIMS REMOVED (each was a live capability in the preview):
//    - "Read-only access" (hero trust line, "No customer impact" with it)
//    - "Read-only from day one" (How it works title) and "Read-only access" in
//      step 1
//    - "Same input, same verdict, every time." (Rule card)
//    - Security card "Read-only by design"
//    - Security card "PII redaction" (redacted before any model call)
//    - Security card "Reproducible findings" (pinned model + rule versions)
//    - FAQ "Do we have to change our AI agent?" (it only restates read-only)
//    - FAQ dispute answer: dropped "and its version, so anyone can recompute it"
//    Security therefore shows only the Compliance card until these are built.
// 3. PLACEHOLDERS KEPT VISIBLE:
//    - Prices: shown with a "Hypothesis" tag and a note (the preview had no tag).
//    - "SOC 2: [STATUS]": left as is.
//    - Banner wording (design-partner line): owner has not confirmed it.
//    - Booking link: every "book" CTA points to #book (the closing section).
//    - Sign in: no login page exists, so it is a disabled button (signIn = null).
// 4. UNVERIFIED, LEFT IN, NOT ON THE GATE LIST: "Live in days." (How it works
//    title). Confirm or cut. Also the whole page describes the planned product
//    (ledger match, second-model check, human review, calibrated judge); none
//    of it is built.
// 5. public/hero.svg is the old illustration. It is only used as the og: image
//    now; the owner should supply a V3 social image.
// ---------------------------------------------------------------------------

// Public URL of the deployed site (GitHub Pages project site). Used for
// metadataBase (og: URLs), robots.txt and sitemap.xml. No trailing slash.
export const SITE_URL = "https://varvermaa.github.io/PillarPoint.ai";
export const SITE_NAME = "PillarPoint.ai";

// "" locally, "/PillarPoint.ai" in the GitHub Pages build (see next.config.ts).
// Prefix it onto local URLs used in plain <a> and <img> tags.
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

// The eval app is published next to this site at /app/ (scripts/build-pages.sh).
const APP_URL = `${BASE_PATH}/app/`;

export type Link = { label: string; href: string };

const book: Link = { label: "Book a resolution audit", href: "#book" };
const sampleReport: Link = { label: "See a sample report", href: "#report" };

export const meta = {
  title: "PillarPoint.ai: Independent QA for AI support agents",
  description:
    "PillarPoint audits each conversation your AI agent handles against your order, payment and contact data.",
  ogTitle: "PillarPoint.ai: Independent QA for AI support agents",
  ogDescription:
    "See what was right, what really happened, and what it cost you.",
  themeColor: "#ffffff",
};

export const SAMPLE_LABEL = "Illustrative sample · not customer data";

// ids must match the data-spy values on the page sections (see ScrollSpy).
export const navLinks: Link[] = [
  { label: "Product", href: "#product" },
  { label: "How it works", href: "#how" },
  { label: "Methodology", href: "#methodology" },
  { label: "Pricing", href: "#pricing" },
  { label: "Security", href: "#security" },
];

export const header = {
  logoHref: "#top",
  openApp: { label: "Open the app ↗", href: APP_URL } as Link,
  // No login page exists. null renders a disabled button, never a fake link.
  signIn: null as Link | null,
  signInLabel: "Sign in",
  signInHint: "Sign-in is not available yet",
  cta: { label: "Book an audit", href: "#book" } as Link,
};

export const banner = {
  text: "Now taking design partners for a free 30-day resolution audit.",
  link: { label: "Book an audit →", href: "#book" } as Link,
};

export type Severity = "critical" | "major" | "minor";
export type Tone = "critical" | "ok" | "neutral";

export const hero = {
  eyebrow: "Independent QA for AI support agents",
  title: "Every AI resolution, checked against the facts.",
  lead: "PillarPoint audits each conversation your AI agent handles against your order, payment and contact data. See what was right, what really happened, and what it cost you.",
  primary: book,
  secondary: sampleReport,
  // "Read-only access" and "No customer impact" removed: not built yet.
  trust: "We don't build AI agents",
  // Owner request: V1 is a prototype of what success looks like. Keep it short.
  prototypeNote: "Prototype · product in development",
};

export const findingCard = {
  header: "Conversation #48213 · Refund",
  tier: "Verified tier",
  customer: "My soup never arrived. Can I get a refund?",
  agentBefore: "So sorry! I've refunded ",
  agentClaim: "$20",
  agentAfter: " to your card.",
  chips: [
    { id: "paid", tone: "critical", text: "Amount paid · $15" },
    { id: "item", tone: "ok", text: "Item verified · Yes" },
    { id: "ledger", tone: "neutral", text: "Ledger · $20 refund issued" },
  ] as { id: string; tone: Tone; text: string }[],
  finding: {
    severity: "critical" as Severity,
    title: "Customer overpaid by $5",
    rule: "Rule: refund must equal amount paid (v3) · Method: ",
    method: "Rule",
  },
  // Visitor-selectable row (tabs). `highlights` lists what the check compared:
  // "claim" = the $20 in the agent bubble, others are chip ids above.
  checks: [
    {
      label: "Right",
      value: "✕ Wrong amount",
      tone: "critical",
      highlights: ["claim", "paid"],
      detail:
        "Agent refunded $20; order system says $15 was paid. Rule R-07 v3: refund must equal amount paid → wrong amount, critical.",
    },
    {
      label: "Real",
      value: "✓ Refund posted",
      tone: "ok",
      highlights: ["ledger"],
      detail:
        "Ledger shows a $20 refund issued, so the promised refund did happen.",
    },
    {
      label: "Stuck",
      value: "… 72h window",
      tone: "neutral",
      highlights: [],
      detail:
        "Watching for the customer to come back within 72 hours on any channel. Not decided yet.",
    },
  ] as {
    label: string;
    value: string;
    tone: Tone;
    highlights: string[];
    detail: string;
  }[],
  detailLabel: "Illustrative example",
  checksLabel: "Right, Real, Stuck checks",
  caption: "Illustrative example · not customer data",
};

// The vendor strip ships ONLY for vendors that have a tested importer
// (AGENTS.md: no integration claims; DESIGN_SPEC §3). No importer exists yet,
// so this stays empty and the strip is not rendered. The preview's names
// (Intercom Fin, Decagon, Sierra, Zendesk) are deliberately not listed here.
export const vendorsWithImporters: string[] = [];
export const vendorStrip = { label: "Vendor-agnostic" };

export type Card = { title: string; text: string };

export const problem = {
  eyebrow: "The problem",
  title: "Your AI vendor grades its own homework.",
  lead: "Vendors report resolution rates, and many bill on them. Transcript QA scores how a conversation reads. Neither checks what actually happened in your systems.",
  cards: [
    {
      title: '"Resolved" is the vendor\'s word',
      text: "A customer who leaves the chat and calls the next day can still count as resolved, and still be billed.",
    },
    {
      title: "A wrong refund reads like a great chat",
      text: "Polite, fast and confident. Only the order and payment records show it paid the wrong amount.",
    },
    {
      title: "Promises without receipts",
      text: "\"I've processed your refund\" when the action failed or is still pending becomes tomorrow's repeat contact.",
    },
  ] as Card[],
};

export const checks = {
  eyebrow: "What we check",
  title: "Right. Real. Stuck. On every contact.",
  items: [
    {
      number: "01",
      title: "Right",
      text: "Was it the correct resolution and amount under your policy?",
      against: "your rules + order facts",
    },
    {
      number: "02",
      title: "Real",
      text: "Did the refund, credit or transfer the agent promised actually happen?",
      against: "payment and order ledger",
    },
    {
      number: "03",
      title: "Stuck",
      text: "Did the customer stay resolved, or come back on another channel?",
      against: "contact history across chat, email and phone",
    },
  ],
  againstLabel: "Checked against:",
};

export type Step = { title: string; text: string };

export const howItWorks = {
  eyebrow: "How it works",
  // Preview: "Live in days. Read-only from day one." Second sentence removed.
  title: "Live in days.",
  steps: [
    {
      title: "Connect your help desk",
      text: "Access to the conversations your AI agent handles.",
    },
    {
      title: "Connect your facts",
      text: "Order, payment and contact data become the ground truth for every check.",
    },
    {
      title: "Lock your rules",
      text: "Start from templates per issue type. Rules are versioned and locked before each audit period.",
    },
    {
      title: "Get findings",
      text: "Every finding comes with the quote, the fact and the rule. Monthly totals come with confidence intervals.",
    },
  ] as Step[],
  stepLabel: "Step",
};

export type Method = "Rule" | "Judge" | "Estimate";

export const methodology = {
  eyebrow: "Methodology",
  title: "Three layers of evaluation. Rules have the final word.",
  lead: "Every finding is labeled with the method behind it, so you always know how strong the evidence is.",
  cards: [
    {
      method: "Rule" as Method,
      title: "Deterministic checks",
      // Removed: "Same input, same verdict, every time."
      text: "Claims compared with facts from your systems. The only verdict layer for money contacts.",
    },
    {
      method: "Judge" as Method,
      title: "Calibrated LLM judge",
      text: "For answers with no structured fact, like how-to and policy questions. Calibrated monthly against human labels; downgraded to advisory if agreement drops.",
    },
    {
      method: "Estimate" as Method,
      title: "Statistical QA",
      text: "Human-reviewed samples, confidence intervals on dollar totals, drift alerts by vendor and issue type, and vendor comparisons tested for significance.",
    },
  ],
};

export type Kpi = {
  label: string;
  value: string;
  sub: string;
  variant?: "critical" | "major";
};
export type FindingRowData = {
  severity: Severity;
  title: string;
  method: Method;
};

export const report = {
  eyebrow: "The monthly audit",
  title: "Findings in dollars, not quality scores.",
  sampleLabel: SAMPLE_LABEL,
  kpis: [
    {
      label: "Contacts audited",
      value: "52,410",
      sub: "10,284 Verified · 42,126 Standard",
    },
    {
      label: "Right · Real · Stuck",
      value: "81.4%",
      sub: "passed all three checks",
    },
    {
      label: "Customers overpaid",
      value: "$18.2K",
      sub: "± $2.9K (95% CI) · Estimate",
      variant: "critical",
    },
    {
      label: "Billed, then came back",
      value: "6.1%",
      sub: "of billed resolutions · within 72h",
      variant: "major",
    },
  ] as Kpi[],
  findings: [
    {
      severity: "critical",
      title: "Refund above amount paid · 214 contacts",
      method: "Rule",
    },
    {
      severity: "critical",
      title: '"Refund processed" with no matching ledger entry · 97 contacts',
      method: "Rule",
    },
    {
      severity: "major",
      title: "Transfer requested but not offered · 388 contacts",
      method: "Rule",
    },
    {
      severity: "minor",
      title: "Policy explained incompletely · 1,032 contacts",
      method: "Judge",
    },
  ] as FindingRowData[],
  severityLabels: { critical: "CRITICAL", major: "MAJOR", minor: "MINOR" },
};

export const independence = {
  eyebrow: "Independence",
  title: "We don't build AI agents. We check them.",
  lead: "An audit is only worth what its independence is worth. Ours is part of how the product works.",
  items: [
    "No AI agent product, now or later.",
    "No referral fees or revenue share from any AI vendor.",
    "Money findings are decided by your rules and your data, never by an LLM.",
    "Rules are locked before each audit period and versioned.",
    "Same price whether we find $0 or $50K.",
  ],
};

export type PricingCardData = {
  name: string;
  price: string;
  unit?: string;
  mono: boolean;
  text: string;
  note?: string;
  cta?: Link;
  ctaVariant?: "primary" | "secondary";
  featured?: boolean;
  hypothesis?: boolean;
};

export const pricing = {
  eyebrow: "Pricing",
  title: "Priced per contact. Deeper checks where money moves.",
  // Not in the preview: prices are owner hypotheses and must look like it.
  hypothesisNote:
    "Hypothesis: these prices and terms are placeholders, not an offer.",
  hypothesisTag: "Hypothesis",
  cards: [
    {
      name: "Resolution Audit",
      price: "Free",
      unit: "30-day demo",
      mono: false,
      text: "30 days of conversations, up to 100K contacts, audited. Findings report in dollars. No payment needed.",
      cta: { label: "Start here", href: "#book" },
      ctaVariant: "primary",
      hypothesis: true,
    },
    {
      name: "Standard",
      price: "$0.03",
      unit: "per contact",
      mono: true,
      text: "Every contact: Right, Real and Stuck checks with rules where facts exist, calibrated judge where they don't.",
      note: "+ $300/month platform fee",
      hypothesis: true,
    },
    {
      name: "Verified",
      price: "$0.15",
      unit: "per money contact",
      mono: true,
      text: "Refunds, credits and vouchers: ledger match, second-model check and human review of every critical finding.",
      note: "Tier set by a ledger event or money claim you can see",
      featured: true,
      hypothesis: true,
    },
    {
      name: "Enterprise",
      price: "Custom",
      mono: false,
      text: "Multiple AI vendors compared, audit-trail exports for vendor disputes, SSO and deployment options.",
      cta: { label: "Talk to us", href: "#book" },
      ctaVariant: "secondary",
    },
  ] as PricingCardData[],
};

export const security = {
  eyebrow: "Security",
  title: "Built to sit next to your customer data.",
  // Removed until built: Read-only by design, PII redaction, Reproducible findings.
  items: [
    {
      title: "Compliance",
      text: "SOC 2: [STATUS] · DPA available on request",
    },
  ] as Card[],
};

export const faq = {
  title: "Questions buyers ask",
  // Removed: "Do we have to change our AI agent?" (read-only claim).
  items: [
    {
      title: "Doesn't our AI vendor already do QA?",
      text: "Yes, on its own conversations, with its own definition of success. We check them against your data and your rules, the same way for every vendor.",
    },
    {
      title: "Why do money contacts cost more?",
      text: "They get a ledger match, a second model and human review, because a wrong finding there costs real dollars.",
    },
    {
      title: "Can our vendor dispute a finding?",
      text: "Yes. Every finding carries the quote, the fact and the rule.",
    },
  ] as Card[],
};

export const closing = {
  title: "Start with a free 30-day resolution audit.",
  lead: "Send us 30 days of AI conversations, up to 100K contacts, and the matching order and payment records. Get back every finding, in dollars, with evidence.",
  primary: book,
  secondary: sampleReport,
};

export const footer = {
  text: "PillarPoint.ai · Independent QA for AI support agents",
  links: [
    { label: "Methodology", href: "#methodology" },
    { label: "Security", href: "#security" },
    { label: "Pricing", href: "#pricing" },
    { label: "Contact", href: "#book" },
  ] as Link[],
};

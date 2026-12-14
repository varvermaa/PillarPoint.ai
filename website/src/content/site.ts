// All page copy and data in one place. Edit text here, not in components.
// Every product claim here should be backed by the repo README (../README.md).

// Public URL of the deployed site (GitHub Pages project site). Used for
// metadataBase (og: URLs), robots.txt and sitemap.xml. No trailing slash.
export const SITE_URL = "https://varvermaa.github.io/PillarPoint.ai";
export const SITE_NAME = "PillarPoint.ai";

// "" locally, "/PillarPoint.ai" in the GitHub Pages build (see next.config.ts).
// Prefix it onto local URLs used in plain <a> and <img> tags.
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const REPO_URL = "https://github.com/varvermaa/PillarPoint.ai";

// The eval app is published next to this site at /app/ (scripts/build-pages.sh).
const APP_URL = `${BASE_PATH}/app/`;

const CONTACT_URL = `${REPO_URL}/issues`;

const LAB_URL = `${REPO_URL}/blob/main/learn/README.md`;

export type Link = { label: string; href: string };

const openApp: Link = { label: "Open the eval app", href: APP_URL };
const startLab: Link = { label: "Start the Python lab", href: LAB_URL };

export const meta = {
  title: "PillarPoint.ai: Offline evals for support agents",
  description:
    "Offline evaluation for customer-support agents that handle refunds, vouchers and promotions: synthetic cases, a regression gate and a judge lab.",
  ogTitle: "PillarPoint.ai: Offline evals for support agents",
  ogDescription:
    "Score refund, voucher and promotion decisions, catch regressions between agent versions and test an AI judge, all offline.",
  themeColor: "#0b1224",
};

export const navLinks: Link[] = [
  { label: "Product", href: "#product" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Get started", href: "#get-started" },
];

export const headerCta: Link = openApp;

export const hero = {
  eyebrow: "Offline evals for support agents",
  title: "See the failures behind the score.",
  lead: "A newer agent can raise its resolution rate while customers come back with the same problem under a new label, and every repeat resolution adds spend. PillarPoint checks each refund, voucher and promotion decision against store policy and puts critical regressions next to the overall number.",
  primary: openApp,
  secondary: startLab,
  image: {
    src: `${BASE_PATH}/hero.svg`,
    width: 800,
    height: 640,
    alt: "Illustration: a lighthouse beam sweeping across a flock of birds, each checked off by the light, in front of a sun drawn with circuit-board lines",
  },
};

export type FeatureIcon = "database" | "target" | "shield" | "pulse";
export type Feature = { icon: FeatureIcon; title: string; text: string };

export const features = {
  eyebrow: "Product",
  title: "Check every financial decision before you release",
  lead: "Support agents that issue refunds and discounts need more than an average score. PillarPoint checks each decision, each regression and the judge that reads the replies.",
  items: [
    {
      icon: "database",
      title: "100 synthetic cases",
      text: "50 refund and 50 promotion cases built from store rules, customer requests and order facts, each with one or more accepted answers.",
    },
    {
      icon: "target",
      title: "Exact decision grading",
      text: "Match the action and normalized dollar amount against the accepted outputs. Paste your own model's JSON and score it locally.",
    },
    {
      icon: "shield",
      title: "Regression gate",
      text: "Compare two agent runs case by case. A critical miss blocks the release, even when the pass rate goes up.",
    },
    {
      icon: "pulse",
      title: "Judge lab",
      text: "Test an AI judge that flags unsupported financial promises. Tune the threshold, read precision, recall and F1, and keep a holdout set.",
    },
  ] as Feature[],
};

export type Step = { number: string; title: string; text: string };

export const howItWorks = {
  eyebrow: "How it works",
  title: "From agent outputs to a release decision in three steps",
  steps: [
    {
      number: "01",
      title: "Run the cases",
      text: "Start with the sample agents, or copy the generated prompt into a model of your choice with payment tools disabled and load its JSON decisions.",
    },
    {
      number: "02",
      title: "Compare versions",
      text: "See which cases the candidate fixes and which earlier passes it breaks. Missing cases are reported separately.",
    },
    {
      number: "03",
      title: "Decide",
      text: "Critical misses block the release. Without them, review coverage and remaining errors before you ship.",
    },
  ] as Step[],
};

export const getStarted = {
  title: "Open it in a browser or build it yourself",
  text: "The app is a single web page: no account, API key, server or network connection. The six-phase Python lab walks you through building the same pipeline with no third-party packages.",
  primary: openApp,
  secondary: startLab,
};

export const footerLinks: Link[] = [
  { label: "GitHub", href: REPO_URL },
  { label: "Python lab", href: LAB_URL },
  { label: "Contact", href: CONTACT_URL },
];

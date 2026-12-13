// All page copy and data in one place. Edit text here, not in components.

// TODO: replace with real contact
export const CONTACT_EMAIL = "hello@pillarpoint.ai";

export const SITE_URL = "https://pillarpoint.ai";
export const SITE_NAME = "PillarPoint.ai";

export type Link = { label: string; href: string };

export const meta = {
  title: "PillarPoint.ai: Evals for LLM apps you can ship with",
  description:
    "PillarPoint.ai helps teams evaluate LLM apps: build datasets from real traffic, write custom scorers, gate releases in CI and trace every run.",
  ogTitle: "PillarPoint.ai: Evals for LLM apps",
  ogDescription:
    "Datasets from real traffic, scorers that fit your product, regression gates in CI and traces for every run.",
  themeColor: "#0b1224",
};

export const navLinks: Link[] = [
  { label: "Product", href: "#product" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Get started", href: "#get-started" },
];

export const headerCta: Link = {
  label: "Get early access",
  href: "#get-started",
};

export const hero = {
  eyebrow: "Evals for LLM apps",
  title: "Shine a light on every AI answer.",
  lead: "PillarPoint turns your production traffic into test sets, scores every response with checks you define, and stops regressions before they reach users.",
  primary: { label: "Get early access", href: "#get-started" } as Link,
  secondary: { label: "See how it works", href: "#how-it-works" } as Link,
  image: {
    src: "/hero.svg",
    width: 800,
    height: 640,
    alt: "Illustration: a lighthouse beam sweeping across a flock of birds, each checked off by the light, in front of a sun drawn with circuit-board lines",
  },
};

export type FeatureIcon = "database" | "target" | "shield" | "pulse";
export type Feature = { icon: FeatureIcon; title: string; text: string };

export const features = {
  eyebrow: "Product",
  title: "Everything you need to trust a model change",
  lead: "Prompts, models and retrieval all drift. PillarPoint gives you one place to measure quality and catch the slip early.",
  items: [
    {
      icon: "database",
      title: "Datasets from real traffic",
      text: "Sample real conversations, label the ones that matter and keep them as versioned test sets.",
    },
    {
      icon: "target",
      title: "Scorers that fit your product",
      text: "Combine code checks, reference answers and LLM judges into scorers that reflect what good means for you.",
    },
    {
      icon: "shield",
      title: "Regression gates in CI",
      text: "Run evals on every pull request and block merges when scores drop below the bar you set.",
    },
    {
      icon: "pulse",
      title: "Traces for every run",
      text: "Inspect prompts, tool calls, retrieved context and scores side by side to see exactly why an answer failed.",
    },
  ] as Feature[],
};

export type Step = { number: string; title: string; text: string };

export const howItWorks = {
  eyebrow: "How it works",
  title: "From live traffic to a safe release in three steps",
  steps: [
    {
      number: "01",
      title: "Capture",
      text: "Send traces from your app with a few lines of code and turn interesting cases into dataset rows.",
    },
    {
      number: "02",
      title: "Score",
      text: "Run your scorers across the dataset for each prompt, model or retrieval change and compare results.",
    },
    {
      number: "03",
      title: "Ship with confidence",
      text: "Gate the merge in CI. If quality holds, ship it. If not, the trace shows you where to look.",
    },
  ] as Step[],
};

export const getStarted = {
  title: "Get early access",
  text: "We are onboarding a small group of teams building with LLMs. Tell us about your app and we will get you set up.",
  primary: {
    label: "Request early access",
    href: `mailto:${CONTACT_EMAIL}?subject=Early%20access`,
  } as Link,
  secondary: { label: "Explore the product", href: "#product" } as Link,
};

export const footerLinks: Link[] = [
  { label: "Product", href: "#product" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Contact", href: `mailto:${CONTACT_EMAIL}` },
];

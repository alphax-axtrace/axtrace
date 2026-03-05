import type { AppKey } from "./apps";

export type WelcomeConfig = {
  title: string;
  tagline?: string;
  bullets?: string[];
  cta?: string;
};

export const DEFAULT_WELCOME: WelcomeConfig = {
  title: "AxTrace Platform",
  tagline: "“Show me what you’ve got.”",
  bullets: ["Ask a question to start."],
  cta: "Tip: Use the quick prompts below.",
};

export const WELCOME_BY_APP: Partial<Record<AppKey, WelcomeConfig>> = {
  tracey: {
    title: "TRACEY Agent",
    tagline: "“Show me what you’ve got.”",
    bullets: [
      "Ask about AxTrace: traceability, evidence, sources, pricing.",
      "Request a short answer + clickable references.",
      "Try: “What is AI traceability and why does it matter?”",
    ],
    cta: "Tip: Use the quick prompts below to start faster.",
  },

  asset: {
    title: "Asset Agent",
    tagline:
      "Installed base visibility for distributors: warranty, parts exposure, service & inventory.",
    bullets: [
      "Find warranty risk by brand/country/customer.",
      "Trace a spare-part batch to affected installed assets (recall readiness).",
      "Spot slow-moving inventory and transfer recommendations across ASEAN.",
      "Identify customers due for maintenance next quarter (service upsell).",
    ],
    cta: "Tip: Use the quick prompts below to run the demo in 10 seconds.",
  },

  hr: {
    title: "HR Agent",
    tagline:
      "HR answers in the Singapore Employment Act. 1968 Part 10 - Holiday, Annual Leave And Sick Leave Entitlements",
    bullets: [
      "Ask about leave entitlements, annual leave and holiday obligations.",
      "I’ll provide a concise executive summary first, with section references available on request.",
    ],
  },

  finance_flow: {
    title: "Finance Agent",
    tagline: "Numbers, explained.",
    bullets: [
      "Ask about finance workflows, reports, or KPI definitions.",
      "Ask for “table format” when you need copy-paste output.",
    ],
  },

  seo_flow: {
    title: "AI SEO Agent",
    tagline: "Convert your content into SEO HTML format",
    bullets: [
      "Generate FAQ + schema, meta title/description, and short sections.",
      "Paste your text to generate SEO HTML page for best results.",
    ],
  },

  scheduler: {
    title: "Scheduler Agent",
    tagline:
      "AI-assisted workforce scheduling for outlets, shifts and fairness balancing.",
    bullets: [
      "See which shifts are unassigned and why.",
      "Balance fairness between full-time and part-time workers.",
      "Inspect rule conflicts such as training requirements, bans or visa limits.",
      "Use the Board to manually assign workers and close gaps.",
    ],
    cta: "Tip: Use the quick prompts below to explore the schedule demo.",
  },
};
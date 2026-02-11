import type { AppKey } from "./apps";

export type WelcomeConfig = {
  title: string;
  tagline?: string;
  bullets?: string[];
  cta?: string;
};

export const DEFAULT_WELCOME: WelcomeConfig = {
  title: "AxTrace Copilot",
  tagline: "“Show me what you’ve got.”",
  bullets: ["Ask a question to start."],
  cta: "Tip: Use the quick prompts below.",
};

export const WELCOME_BY_APP: Partial<Record<AppKey, WelcomeConfig>> = {
  tracey: {
    title: "TRACEY Bot",
    tagline: "“Show me what you’ve got.”",
    bullets: [
      "Ask about AxTrace: traceability, evidence, sources, pricing.",
      "Request a short answer + clickable references.",
      "Try: “What is AI traceability and why does it matter?”",
    ],
    cta: "Tip: Use the quick prompts below to start faster.",
  },
  hr: {
    title: "HR Bot",
    tagline: "Policies in plain English.",
    bullets: [
      "Ask about HR policies, benefits, claims, and forms.",
      "I’ll summarize first, then show details if needed.",
    ],
  },
  finance_flow: {
    title: "Finance Demo Bot",
    tagline: "Numbers, explained.",
    bullets: [
      "Ask about finance workflows, reports, or KPI definitions.",
      "Ask for “table format” when you need copy-paste output.",
    ],
  },
  seo_flow: {
    title: "AI SEO Demo Bot",
    tagline: "SEO answers with structure.",
    bullets: [
      "Generate FAQ + schema, meta title/description, and short sections.",
      "Paste your text to generate SEO html page for best results.",
    ],
  },
};

/* ======================================================================
   src/components/portal/apps.ts
   --------------------------------------------------------------
   CHANGELOG (local timestamp: 2026-03-05 +08:00)

   - ✅ ADD: Scheduler Agent (key="scheduler")
       • type: "demo" (local deterministic MVP; no Dify required yet)
       • envKey placeholder kept for backward-compat (future Dify hookup)
       • prompts tuned for scheduling enquiry + gap/fairness/conflicts

   - ✅ Types improved:
       • AppType explicitly includes "demo"
       • getAppDef() safer typing
   ====================================================================== */

export const APPS = [
  {
    key: "tracey",
    name: "TRACEY Agent",
    type: "chatbot",
    envKey: "DIFY_APP_TRACEY_KEY",
    prompts: [
      "axtrace ai traceability benefits",
      "what is ai traceability for axtrace",
      "axtrace pricing plan",
    ],
  },

  {
    key: "asset",
    name: "Asset Agent",
    type: "demo", // local deterministic demo (no Dify)
    envKey: "DIFY_APP_ASSET_DEMO_UNUSED",
    prompts: [
      "Show Grundfos assets in Singapore with warranty expiring within 6 months",
      "Trace spare part batch SEAL-2025-034 used in Malaysia",
      "Show slow-moving inventory in Thailand and transfer recommendations",
      "Which customers are due for maintenance next quarter?",
    ],
  },

  {
    key: "hr",
    name: "HR Agent",
    type: "chatbot",
    envKey: "DIFY_APP_HR_KEY",
    prompts: [
      "annual leave",
      "public holiday",
      "sick leave",
      "public holiday annual leave sick leave",
      "How many days of sick leave if hospitalised?",
    ],
  },

  {
    key: "finance_flow",
    name: "Finance Agent",
    type: "chatbot",
    envKey: "DIFY_APP_FINANCE_FLOW_KEY",
    prompts: [
      "Check AP",
      "Check AR",
    ],
  },

  {
    key: "seo_flow",
    name: "AI SEO Agent",
    type: "chatbot",
    envKey: "DIFY_APP_SEO_FLOW_KEY",
    prompts: [
      "Generate meta title + description",
      "Create FAQ schema",
      "Rewrite for SEO",
    ],
  },

  // =========================================================
  // Scheduler Agent (AxTrace Workforce Scheduling MVP)
  // =========================================================

  {
    key: "scheduler",
    name: "Scheduler Agent",
    type: "demo",
    envKey: "DIFY_APP_SCHEDULER_DEMO_UNUSED",
    prompts: [
      "Show unassigned shifts for next week",
      "Why is Fri NIGHT Outlet A unassigned?",
      "Summarize off-days and part-timer submissions",
      "Balance fairness: distribute hours more evenly",
      "Relax rule: allow untrained with warning for urgent coverage",
    ],
  },

  {
    key: "claims",
    name: "Claims Agent",
    type: "workspace",
    envKey: "DIFY_APP_CLAIMS_FLOW_KEY",
    prompts: [
      "List claims in MAIN workspace",
      "Show rejected claims with reason",
      "Open latest claim detail"
    ],
  }
] as const;

/* =========================================================
   TYPES
========================================================= */

export type AppDef = {
  readonly key: string;
  readonly name: string;

  // ✅ ADD (optional, no breaking change)
  readonly labelKey?: string;
  readonly shortLabelKey?: string;

  readonly type: "chatbot" | "chatflow" | "demo" | "workspace";
  readonly envKey: string;
  readonly prompts: readonly string[];
};

export type AppKey = AppDef["key"];

export type AppType =
  | "chatbot"
  | "chatflow"
  | "demo"
  | "workspace";

/* =========================================================
   HELPERS
========================================================= */

export function getAppDef(appKey: AppKey): AppDef {
  const app = APPS.find((a) => a.key === appKey);

  if (!app) {
    throw new Error(`Unknown appKey: ${appKey}`);
  }

  return app;
}
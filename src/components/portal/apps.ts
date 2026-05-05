/* ======================================================================
   src/components/portal/apps.ts

   PURPOSE
  --------------------------------------------------------------
    Defines the application catalog:

    Source of truth for all available apps (agents)
    Controls:
    app identity (key)
    display metadata (name)
    routing type (workspace)
    prompts (for chat-based apps)
   --------------------------------------------------------------
   CHANGELOG (local timestamp: 2026-03-05 +08:00)

   - ✅ ADD: Scheduler Agent (key="scheduler")
       • type: "demo" (local deterministic MVP; no Dify required yet)
       • envKey placeholder kept for backward-compat (future Dify hookup)
       • prompts tuned for scheduling enquiry + gap/fairness/conflicts

   - ✅ Types improved:
       • AppType explicitly includes "demo"
       • getAppDef() safer typing

   2026-03-23
   - ✅ ADD: i18n label metadata for app display
       • labelKey for full translated app name
       • shortLabelKey for optional short translated label
   - ✅ KEEP: existing app name / key / type / envKey / prompts unchanged
   - ✅ KEEP: no behavior change until UI chooses to use labelKey

   2026-03-23 (typing fix)
   - ✅ FIX: explicitly type APPS as readonly AppDef[]
   - ✅ FIX: ensure selectedApp.labelKey / shortLabelKey are recognized by TypeScript
   - ✅ KEEP: no runtime logic change

   2026-03-24
   - ✅ HYBRID CONTENT PREP: keep prompts in apps.ts as backward-compatible fallback
   - ✅ KEEP: claims / scheduler / tracey can migrate prompt display to agent content resolver incrementally
   - ✅ KEEP: apps.ts remains the stable app metadata registry for current MVP
   - ✅ NO BREAK: no prompt removal yet until UI is switched to hybrid content source

   2026-05-05
    - ADD: scheduler_v2 app entry
    - KEEP: reuse scheduler demo envKey for placeholder
    - KEEP: prompts aligned with scheduler use case
    - FIX: ensure display name uses human-readable "Scheduler Agent_v2"
    - NOTE: labelKey reused from scheduler (no i18n change in Phase 1)
   ====================================================================== */

/* =========================================================
   TYPES
========================================================= */

export type AppType =
  | "chatbot"
  | "chatflow"
  | "demo"
  | "workspace";

export type AppKey =
  | "tracey"
  | "asset"
  | "hr"
  | "finance_flow"
  | "seo_flow"
  | "scheduler"
  | "scheduler_v2"
  | "claims"
  | "control_tower"
  | "room_control"
  | "workforce_insight"
  | "replay"
  ;

export type AppDef = {
  readonly key: AppKey;
  readonly name: string;
  readonly labelKey?: string;
  readonly shortLabelKey?: string;
  readonly type: AppType;
  readonly envKey: string;
  readonly prompts: readonly string[];
};

/* =========================================================
   APP MODE SUPPORT
========================================================= */

export type AppMode = "conversation" | "operational";

export const APP_MODE_SUPPORT: Record<AppKey, readonly AppMode[]> = {
  tracey: ["operational", "conversation"],
  asset: ["operational", "conversation"],
  hr: ["conversation", "operational"],
  finance_flow: ["operational", "conversation"],
  seo_flow: ["conversation"],
  scheduler: ["operational", "conversation"],
  scheduler_v2: ["operational", "conversation"],
  claims: ["operational", "conversation"],
  control_tower: ["operational"],
  room_control: ["operational"],
  workforce_insight: ["operational"],
  replay: ["operational"],
};

/* =========================================================
   APPS
========================================================= */

export const APPS: readonly AppDef[] = [
  {
    key: "tracey",
    name: "TRACEY Agent",
    labelKey: "platform.traceyAgent",
    shortLabelKey: "platform.tracey",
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
    labelKey: "platform.assetAgent",
    shortLabelKey: "platform.asset",
    type: "demo",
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
    labelKey: "platform.hrAgent",
    shortLabelKey: "platform.hr",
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
    labelKey: "platform.financeAgent",
    shortLabelKey: "platform.finance",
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
    labelKey: "platform.aiSeoAgent",
    shortLabelKey: "platform.seo",
    type: "chatbot",
    envKey: "DIFY_APP_SEO_FLOW_KEY",
    prompts: [
      "Generate meta title + description",
      "Create FAQ schema",
      "Rewrite for SEO",
    ],
  },

  {
    key: "scheduler",
    name: "Scheduler Agent",
    labelKey: "platform.schedulerAgent",
    shortLabelKey: "platform.scheduler",
    type: "workspace",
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
    key: "scheduler_v2",
    name: "Scheduler Agent_v2",
    labelKey: "platform.schedulerAgent",
    shortLabelKey: "platform.scheduler",
    type: "workspace",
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
    labelKey: "platform.claimsAgent",
    shortLabelKey: "platform.claims",
    type: "workspace",
    envKey: "DIFY_APP_CLAIMS_FLOW_KEY",
    prompts: [
      "List claims in MAIN workspace",
      "Show rejected claims with reason",
      "Open latest claim detail",
    ],
  },
  {
    key: "control_tower",
    name: "Control Tower",
    labelKey: "platform.controlTowerAgent",
    shortLabelKey: "platform.controlTowerShort",
    type: "workspace",
    envKey: "DIFY_APP_CONTROL_TOWER_DEMO_UNUSED",
    prompts: [
      "Show network performance overview",
      "Which plant requires attention?",
      "Summarize network risks",
      "Highlight output impact across plants",
    ],
  },
  {
    key: "replay",
    name: "Replay",
    labelKey: "platform.replay",
    shortLabelKey: "platform.replayShort",
    type: "workspace", // ✅ important (same as control tower feel)
    envKey: "REPLAY_LOCAL_DEMO",
    prompts: [
      "Replay operations timeline",
      "Show deviation and explanation",
      "Investigate what happened",
    ],
  },
  {
    key: "room_control",
    name: "Room Control",
    labelKey: "platform.roomControl",
    shortLabelKey: "platform.roomControlShort",
    type: "workspace",
    envKey: "DIFY_APP_ROOM_CONTROL_UNUSED",
    prompts: [
      "Show today's room operations",
      "Which rooms require attention?",
      "Show upcoming arrivals",
      "Compare long-term vs short-term invoices",
    ],
  },
  {
    key: "workforce_insight",
    name: "Workforce Insight",
    labelKey: "platform.workforceInsight",
    shortLabelKey: "platform.workforceInsightShort",
    type: "workspace",
    envKey: "DIFY_APP_WORKFORCE_INSIGHT_UNUSED",
    prompts: [
      "Show top performing workers",
      "Which workers have discipline issues?",
      "Summarize workforce utilization",
      "Show workforce traceability",
    ],
  },
];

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

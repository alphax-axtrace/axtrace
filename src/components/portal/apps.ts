/* ======================================================================
   src/components/portal/apps.ts

   PURPOSE
   --------------------------------------------------------------
   Defines the application catalog:

   Source of truth for all available apps (agents)

   Controls:
   - app identity (key)
   - display metadata (name)
   - routing type (workspace)
   - prompts (for app experiences)

   --------------------------------------------------------------
   CHANGELOG

   2026-05-11
   - ADD: Sales Traction workspace app
   - ADD: sales_traction AppKey
   - ADD: operational-only mode support
   - KEEP: additive-only implementation
   - KEEP: existing app keys, tenant logic, routing, auth, and backend contracts unchanged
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
  | "payroll"
  | "seo_flow"
  | "scheduler"
  | "opsIntake"
  | "sales_traction"
  | "support_hub"
  | "claims"
  | "control_tower"
  | "room_control"
  | "workforce_insight"
  | "replay";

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
  tracey: ["conversation", "operational"],
  asset: ["operational", "conversation"],
  hr: ["conversation", "operational"],
  finance_flow: ["operational"],
  payroll: ["operational"],
  seo_flow: ["conversation"],
  scheduler: ["operational", "conversation"],
  opsIntake: ["operational"],
  sales_traction: ["operational"],
  support_hub: ["operational"],
  claims: ["operational"],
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
    name: "TRACEY",
    labelKey: "platform.traceyAgent",
    shortLabelKey: "platform.tracey",
    type: "chatbot",
    envKey: "DIFY_APP_TRACEY_KEY",
    prompts: [
      "axtrace ai traceability benefits",
      "what is ai traceability for axtrace",
      "axtrace pricing plan",

      // "Show enterprise quality evidence review",
      // "Show traceability coverage by plant",
      // "Trace JO JC26001266",
      // "Trace JO JC26000748",
      // "Trace JO JC26001367"

    ],
  },

  {
    key: "asset",
    name: "Assets",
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
    name: "HR Operations",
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
    name: "Finance Operations",
    labelKey: "platform.financeAgent",
    shortLabelKey: "platform.finance",
    type: "workspace",
    envKey: "FINANCE_OPERATIONS_RUNTIME",
    prompts: [
      "Show AP invoices",
      "Show pending approvals",
      "Show paid invoices",
    ],
  },
  {
    key: "payroll",
    name: "Payroll Agent",
    labelKey: "platform.payrollAgent",
    shortLabelKey: "platform.payroll",
    type: "workspace",
    envKey: "PAYROLL_OPERATIONS_RUNTIME",
    prompts: [
      "Show payroll cycles",
      "Show payroll validation summary",
      "Show payroll preview",
      "Export payroll Excel",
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
    name: "Scheduling",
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
    key: "opsIntake",
    name: "Situation Center",
    labelKey: "platform.opsIntakeAgent",
    shortLabelKey: "platform.opsIntake",
    type: "workspace",
    envKey: "DIFY_APP_SCHEDULER_DEMO_UNUSED",
    prompts: [
      "Show operational situations requiring attention",
      "Investigate production quality drift",
      "Review workforce allocation conflicts",
      "Validate claims anomaly evidence",
      "Summarize operational risks across teams",
    ],
  },

  {
    key: "sales_traction",
    name: "Sales Traction",
    labelKey: "platform.salesTraction",
    shortLabelKey: "platform.salesTractionShort",
    type: "workspace",
    envKey: "SALES_TRACTION_DEMO",
    prompts: [
      "Show conversations needing movement",
      "Show dormant sales conversations",
      "Show follow-ups due today",
      "Summarize weekly traction health",
    ],
  },
  {
    key: "support_hub",
    name: "Support Hub",
    labelKey: "platform.supportHub",
    shortLabelKey: "platform.supportHubShort",
    type: "workspace",
    envKey: "SUPPORT_HUB_DEMO",
    prompts: [
      "Show open support tickets",
      "Show high priority support issues",
      "Create a support ticket",
      "Summarize unresolved support items",
    ],
  },
  {
    key: "claims",
    name: "Claims Review",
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
    type: "workspace",
    envKey: "REPLAY_LOCAL_DEMO",
    prompts: [
      "Replay operations timeline",
      "Show deviation and explanation",
      "Investigate what happened",
    ],
  },

  {
    key: "room_control",
    name: "Room Operations",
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
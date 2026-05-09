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

   2026-03-05
   - ADD: Scheduler app (key="scheduler")
     • type: "demo" for deterministic local MVP execution
     • envKey placeholder preserved for future backend integration
     • prompts aligned to workforce scheduling and operational gaps
   - IMPROVE: AppType typing safety
   - IMPROVE: safer getAppDef() typing

   2026-03-23
   - ADD: i18n metadata support
     • labelKey for translated app labels
     • shortLabelKey for compact UI labels
   - KEEP: existing app identity and behavior unchanged
   - KEEP: backward compatibility for current UI rendering

   2026-03-23 (typing fix)
   - FIX: explicitly type APPS as readonly AppDef[]
   - FIX: ensure labelKey / shortLabelKey are TypeScript-safe
   - KEEP: no runtime behavior changes

   2026-03-24
   - PREP: hybrid content migration support
   - KEEP: prompts as fallback source during phased migration
   - KEEP: stable app metadata registry for MVP compatibility
   - KEEP: no breaking changes during hybrid rollout

   2026-05-05
   - ADD: opsIntake app entry
   - KEEP: placeholder envKey reuse for MVP stability
   - KEEP: additive-only implementation approach
   - KEEP: no routing or backend workflow changes

   2026-05-09
   - MVP1: reposition AxTrace toward AI-powered Operations Workspace
   - ADD: operational workspace mode support mapping
   - ADD: operational-only app enforcement for:
       • Situation Center
       • Control Tower
       • Replay
       • Room Operations
       • Workforce Insight
   - RENAME: Scheduler Agent -> Scheduling
   - RENAME: HR Agent -> HR Operations
   - RENAME: Finance Agent -> Finance Operations
   - RENAME: Claims Agent -> Claims Review
   - RENAME: Room Control -> Room Operations
   - RENAME: Ops Intelligence Agent -> Situation Center
   - ALIGN: app naming with operational workflow navigation
   - KEEP: app keys, tenant logic, routing, auth, and backend contracts unchanged
   - KEEP: Security by Design and additive-only MVP implementation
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
  | "opsIntake"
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
  opsIntake: ["operational"],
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
    name: "TRACEY",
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

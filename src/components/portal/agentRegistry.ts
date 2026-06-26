/* ======================================================================
   src/components/portal/agentRegistry.ts

   PURPOSE

   Central registry for:
   1. agent grouping (sidebar grouping)
   2. display label (UI name)
   3. operational workflow classification

   Acts as:
   UI grouping + display abstraction layer

   ----------------------------------------------------------------------
   CHANGELOG

   2026-05-05
   - ADD: opsIntake agent definition
   - KEEP: group aligned with workforce domain
   - KEEP: label consistent with scheduler naming
   - NOTE: no change to existing agents (strict additive)

   2026-05-09
   - MVP1: reposition AxTrace into AI-powered Operations Workspace
   - REPLACE: legacy domain groups with operational workflow groups
   - ADD: home / monitor / investigate / operate / knowledge
   - MOVE: apps into operational lifecycle navigation
   - KEEP: app keys, routing, permissions, tenant logic unchanged

   2026-05-09 (update)
   - MOVE: TRACEY before AI SEO Agent in knowledge section
   - RENAME: Finance Agent -> Finance Operations
   - RENAME: Room Control -> Room Operations

   2026-05-11
   - ADD: sales_traction under home group
   - KEEP: Situation Center first in home group
   - KEEP: strict additive registry update
   ====================================================================== */

import type { AppKey } from "./apps";

export type AgentGroup =
  | "home"
  | "monitor"
  | "investigate"
  | "operate"
  | "knowledge";

export type AgentDefinition = {
  key: AppKey;
  label: string;
  group: AgentGroup;
};

export const AGENT_REGISTRY: Record<AppKey, AgentDefinition> = {
  opsIntake: {
    key: "opsIntake",
    label: "Situation Center",
    group: "home",
  },

  sales_traction: {
    key: "sales_traction",
    label: "Sales Traction",
    group: "home",
  },
  support_hub: {
    key: "support_hub",
    label: "Support Hub",
    group: "operate",
  },
  control_tower: {
    key: "control_tower",
    label: "Control Tower",
    group: "monitor",
  },

  workforce_insight: {
    key: "workforce_insight",
    label: "Workforce Insight",
    group: "monitor",
  },

  replay: {
    key: "replay",
    label: "Replay",
    group: "investigate",
  },

  claims: {
    key: "claims",
    label: "Claims Review",
    group: "investigate",
  },

  scheduler: {
    key: "scheduler",
    label: "Scheduling",
    group: "operate",
  },

  hr: {
    key: "hr",
    label: "HR Operations",
    group: "operate",
  },

  finance_flow: {
    key: "finance_flow",
    label: "Finance Operations",
    group: "operate",
  },

  payroll: {
    key: "payroll",
    label: "Payroll Agent",
    group: "operate",
  },

  asset: {
    key: "asset",
    label: "Assets",
    group: "operate",
  },

  room_control: {
    key: "room_control",
    label: "Room Operations",
    group: "operate",
  },

  tracey: {
    key: "tracey",
    label: "TRACEY",
    group: "knowledge",
  },

  seo_flow: {
    key: "seo_flow",
    label: "AI SEO Agent",
    group: "knowledge",
  },
};
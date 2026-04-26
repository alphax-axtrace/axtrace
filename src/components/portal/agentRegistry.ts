// src/components/portal/agentRegistry.ts
import type { AppKey } from "./apps";

export type AgentGroup =
  | "core"
  | "workforce"
  | "finance"
  | "facility"
  | "tools"
  | "platform";

export type AgentDefinition = {
  key: AppKey;
  label: string;
  group: AgentGroup;
};

export const AGENT_REGISTRY: Record<AppKey, AgentDefinition> = {
  tracey: { key: "tracey", label: "TRACEY Agent", group: "platform" },

  scheduler: { key: "scheduler", label: "Scheduler Agent", group: "workforce" },
  control_tower: { key: "control_tower", label: "Control Tower", group: "core" },
  claims: { key: "claims", label: "Claims Agent", group: "finance" },

  hr: { key: "hr", label: "HR Agent", group: "workforce" },
  workforce_insight: {
    key: "workforce_insight",
    label: "Workforce Insight",
    group: "workforce",
  },

  finance_flow: {
    key: "finance_flow",
    label: "Finance Agent",
    group: "finance",
  },

  asset: { key: "asset", label: "Asset Agent", group: "facility" },
  room_control: {
    key: "room_control",
    label: "Room Control",
    group: "facility",
  },

  seo_flow: {
    key: "seo_flow",
    label: "AI SEO Agent",
    group: "tools",
  },
  replay: {
    key: "replay",
    label: "Replay",
    group: "core",
  },
};
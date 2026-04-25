// src/components/portal/tenantPolicy.ts
import type { AppKey } from "./apps";
export const TENANT_PINNED: Partial<Record<string, AppKey[]>> = {
  demo: ["scheduler", "control_tower", "claims"],
  infinix: ["scheduler", "workforce_insight"],
  armstrong: ["control_tower"],
  alphaxtec: ["claims", "room_control"],
};
export const TENANT_POLICY: Record<string, AppKey[]> = {
  demo: [
    "scheduler",
    "control_tower",
    "claims",
    "hr",
    "workforce_insight",
    "finance_flow",
    "asset",
    "room_control",
    "seo_flow",
    "tracey",
  ],

  infinix: [
    "scheduler",
    "workforce_insight",
  ],

  armstrong: [
    "control_tower",
//    "asset",
//    "workforce_insight",
  ],

  alphaxtec: [
    "scheduler",
    "control_tower",
    "claims",
    "hr",
    "workforce_insight",
    "finance_flow",
    "asset",
    "room_control",
    "seo_flow",
    "tracey",
  ],
};
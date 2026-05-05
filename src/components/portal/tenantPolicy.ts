/* ======================================================================
   src/components/portal/tenantPolicy.ts

   PURPOSE

   Controls tenant-level access:

    1. which agents are visible per tenant
    2. optional pinned shortcuts

    Acts as:
      authorization + feature exposure layer
   --------------------------------------------------------------
   CHANGELOG (local timestamp: 2026-03-05 +08:00)

   2026-05-05
    - ADD: scheduler_v2 to TENANT_POLICY for target tenant(s)
    - KEEP: no removal of existing agents
    - OPTIONAL: add scheduler_v2 to TENANT_PINNED for quick access
    - NOTE: ensures scheduler_v2 is accessible without affecting existing agents
   ====================================================================== */
import type { AppKey } from "./apps";
export const TENANT_PINNED: Partial<Record<string, AppKey[]>> = {
  demo: ["scheduler", "control_tower", "replay"],
  infinix: ["scheduler"],
  armstrong: ["control_tower"],
  alphaxtec: ["claims", "room_control"],
};
export const TENANT_POLICY: Record<string, AppKey[]> = {
  demo: [
    "scheduler",
    "scheduler_v2",
    "control_tower",
    "claims",
    "replay", 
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
    "scheduler_v2",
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
    "scheduler_v2",
  ],
};
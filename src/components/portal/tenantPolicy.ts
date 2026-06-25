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
    - ADD: opsIntake to TENANT_POLICY for target tenant(s)
    - KEEP: no removal of existing agents
    - OPTIONAL: add opsIntake to TENANT_PINNED for quick access
    - NOTE: ensures opsIntake is accessible without affecting existing agents
   ====================================================================== */
import type { AppKey } from "./apps";
export const TENANT_PINNED: Partial<Record<string, AppKey[]>> = {
  demo: ["scheduler", "control_tower", "replay"],
  infinix: ["scheduler"],
  armstrong: ["control_tower"],
  alphaxtec: ["sales_traction"],
};
export const TENANT_POLICY: Record<string, AppKey[]> = {
  demo: [
    "scheduler",
    "opsIntake",
    "sales_traction",
    "support_hub",
    "control_tower",
    "claims",
    "replay",
    "hr",
    "workforce_insight",
    "finance_flow",
    "asset",
    "room_control",
    // "tracey",
    "seo_flow",
  ],

  infinix: [
    "scheduler",
    "workforce_insight",
    "support_hub",
    // "tracey",
    // "opsIntake",
  ],

  armstrong: [
    "control_tower",
//    "opsIntake",
    "support_hub",
    "tracey",
//    "asset",
//    "workforce_insight",
  ],

  alphaxtec: [
    "finance_flow",
    "tracey",
    "scheduler",
//    "control_tower",
    "sales_traction",
    "claims",
//    "hr",
//    "workforce_insight",
//    "asset",
//    "room_control",
//    "seo_flow",
    "opsIntake",
    "support_hub",
  ],
};
/* ======================================================================
   src/lib/workforceInsight/repo/resolveWorkforceDataSource.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-16
   - FIX: fallback to demo repo when tenant is empty
   ====================================================================== */

import { workforceDemoRepo } from "./workforceDemoRepo";
import { workforceScheduleRepo } from "./workforceScheduleRepo";
import type { ShiftRecord } from "../types";

export type WorkforceDataSourceRepo = {
  getShifts: (tenantId?: string | null) => Promise<ShiftRecord[]>;
};

export function resolveWorkforceDataSource(
  tenantLabel?: string | null
): WorkforceDataSourceRepo {
  const tenant = (tenantLabel ?? "").trim().toLowerCase();

  console.log("[workforceInsight] tenantLabel =", tenantLabel);
  console.log("[workforceInsight] tenant =", tenant);

  // ✅ FIX: treat empty as demo
  if (!tenant || tenant === "demo") {
    console.log("[workforceInsight] using workforceDemoRepo");
    return workforceDemoRepo;
  }

  console.log("[workforceInsight] using workforceScheduleRepo");
  return workforceScheduleRepo;
}
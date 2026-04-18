/* ======================================================================
   src/lib/workforceInsight/repo/resolveWorkforceDataSource.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-16
   - FIX: fallback to demo repo when tenant is empty

   2026-04-17
   - ALIGN: shared repo contract with workforceScheduleRepo params shape
   - KEEP: resolver only decides data source, caller still passes tenantId
   ====================================================================== */

import { workforceDemoRepo } from "./workforceDemoRepo";
import { workforceScheduleRepo } from "./workforceScheduleRepo";
import type { ShiftRecord } from "../types";

export type WorkforceGetShiftsParams = {
  tenantId?: string | null;
  scheduleDate?: string | null;
};

export type WorkforceDataSourceRepo = {
  getShifts: (params?: WorkforceGetShiftsParams) => Promise<ShiftRecord[]>;
};

export function resolveWorkforceDataSource(
  tenantLabel?: string | null
): WorkforceDataSourceRepo {
  const tenant = (tenantLabel ?? "").trim().toLowerCase();

  console.log("[workforceInsight] tenantLabel =", tenantLabel);
  console.log("[workforceInsight] tenant =", tenant);

  if (!tenant || tenant === "demo") {
    console.log("[workforceInsight] using workforceDemoRepo");
    return workforceDemoRepo as WorkforceDataSourceRepo;
  }

  console.log("[workforceInsight] using workforceScheduleRepo");
  return workforceScheduleRepo;
}
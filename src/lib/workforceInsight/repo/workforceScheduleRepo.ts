/* ======================================================================
   src/lib/workforceInsight/repo/workforceScheduleRepo.ts

   PURPOSE
   ----------------------------------------------------------------------
   Fetch real Workforce Insight data by reusing the existing Scheduler
   init contract.

   DESIGN
   ----------------------------------------------------------------------
   - Reuse scheduler gateway-first API
   - Send same payload shape used by Scheduler:
     { tenant_id, schedule_date, mode: "init" }
   - Read hydrated slots from:
     output_json.state.slots
   - Read worker names from:
     output_json.state.workers
   - Normalize slots into ShiftRecord[]

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-16
   - REPLACE: /api/scheduler/results integration
   - ALIGN: use Scheduler init request contract
   - READ: output_json.state.slots
   - ADD: worker name lookup from output_json.state.workers
   - KEEP: thin repo, no direct DynamoDB access
   - FIX: fallback to existing client tenant (no duplicate resolver)
   ====================================================================== */

import { normalizeShift } from "../mappers/normalizeShift";
import type { ShiftRecord } from "../types";

type SchedulerWorker = {
  id?: string;
  worker_id?: string;
  name?: string;
};

type SchedulerSlot = {
  assigned_worker_id?: string;
  assigned_worker_label?: string;
  outlet_id?: string;
  outlet_name?: string;
  date?: string;
  start?: string;
  end?: string;
  duration_hours?: number;
  status?: string;
  shift?: string;
  remarks?: string;
};

type SchedulerGatewayState = {
  slots?: SchedulerSlot[];
  workers?: SchedulerWorker[];
};

type SchedulerGatewayOutput = {
  state?: SchedulerGatewayState;
};

type SchedulerGatewayResponse = {
  ok?: boolean;
  tenant_id?: string;
  schedule_date?: string;
  week_label?: string;
  source?: string;
  output_json?: SchedulerGatewayOutput;
};

function buildWorkerNameMap(
  workers: SchedulerWorker[]
): Record<string, string> {
  const map: Record<string, string> = {};

  for (const worker of workers) {
    const workerId = (worker.worker_id ?? worker.id ?? "").trim();
    const workerName = (worker.name ?? "").trim();

    if (!workerId || !workerName) {
      continue;
    }

    map[workerId] = workerName;
  }

  return map;
}

function resolveTenantFallback(): string {
  if (typeof window === "undefined") {
    return "";
  }

  // ✅ use existing global tenant if already resolved elsewhere
  const w = window as unknown as {
    __AXTRACE_TENANT__?: string;
  };

  if (w.__AXTRACE_TENANT__) {
    return w.__AXTRACE_TENANT__.trim().toLowerCase();
  }

  // ✅ fallback to demo ONLY if nothing else is available
  const hostname = window.location.hostname.toLowerCase();

  if (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname.startsWith("192.168.")
  ) {
    return "demo";
  }

  return "";
}

export const workforceScheduleRepo = {
  async getShifts(tenantId?: string | null): Promise<ShiftRecord[]> {
    try {
      let tenant = (tenantId ?? "").trim().toLowerCase();

      // ✅ FIX: use existing resolved tenant (NOT re-implement logic)
      if (!tenant) {
        tenant = resolveTenantFallback();
      }

      if (!tenant) {
        console.error("[workforceScheduleRepo] missing tenantId");
        return [];
      }

      const payload = {
        tenant_id: tenant,
        schedule_date: "2026-04-09",
        mode: "init",
      };

      const response = await fetch("/api/scheduler/run", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const text = await response.text();
        console.error("[workforceScheduleRepo] response not ok", text);
        return [];
      }

      const json = (await response.json()) as SchedulerGatewayResponse;

      if (!json.ok) {
        console.error("[workforceScheduleRepo] response ok=false", json);
        return [];
      }

      const state = json.output_json?.state;

      if (!state) {
        console.error("[workforceScheduleRepo] missing output_json.state", json);
        return [];
      }

      const slots = Array.isArray(state.slots) ? state.slots : [];
      const workers = Array.isArray(state.workers) ? state.workers : [];

      const workerNameMap = buildWorkerNameMap(workers);

      return slots.map((slot) => normalizeShift(slot, workerNameMap));
    } catch (error) {
      console.error("[workforceScheduleRepo] fetch error", error);
      return [];
    }
  },
};
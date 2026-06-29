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
   - Allow Workforce Insight to request a selected week dynamically

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-16
   - REPLACE: /api/scheduler/results integration
   - ALIGN: use Scheduler init request contract
   - READ: output_json.state.slots
   - ADD: worker name lookup from output_json.state.workers
   - KEEP: thin repo, no direct DynamoDB access
   - FIX: fallback to existing client tenant (no duplicate resolver)

   2026-04-17
   - ADD: dynamic scheduleDate input for Workforce Insight week filter
   - REMOVE: hardcoded schedule_date payload
   - KEEP: scheduler init contract unchanged
   ====================================================================== */

import { normalizeShift } from "../mappers/normalizeShift";
import type { ShiftRecord } from "../types";

type SchedulerSlot = {
  assigned_worker_id?: string;
  assigned_worker_label?: string;
  worker_id?: string;
  worker_name?: string;
  worker_label?: string;
  outlet_id?: string;
  outlet_name?: string;
  restaurant_name?: string;
  date?: string;
  start?: string;
  end?: string;
  duration_hours?: number;
  status?: string;
  shift?: string;
  remarks?: string;
};

type GetShiftsParams = {
  tenantId?: string | null;
  scheduleDate?: string | null;
  startDate?: string | null;
  endDate?: string | null;
};

function resolveTenantFallback(): string {
  if (typeof window === "undefined") {
    return "";
  }

  const w = window as unknown as {
    __AXTRACE_TENANT__?: string;
  };

  if (w.__AXTRACE_TENANT__) {
    return w.__AXTRACE_TENANT__.trim().toLowerCase();
  }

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

function resolveDateRange(params?: GetShiftsParams): {
  startDate: string;
  endDate: string;
} {
  const fallbackDate = resolveScheduleDate(params?.scheduleDate);

  const startDate = (params?.startDate ?? "").trim() || fallbackDate;
  const endDate = (params?.endDate ?? "").trim() || startDate;

  return {
    startDate,
    endDate,
  };
}

function resolveScheduleDate(scheduleDate?: string | null): string {
  const normalized = (scheduleDate ?? "").trim();

  if (normalized) {
    return normalized;
  }

  // ✅ fallback = TODAY (safe, not fake)
  return new Date().toISOString().slice(0, 10);
}

export const workforceScheduleRepo = {
  async getShifts(params?: GetShiftsParams): Promise<ShiftRecord[]> {
    try {
      let tenant = (params?.tenantId ?? "").trim().toLowerCase();

      if (!tenant) {
        tenant = resolveTenantFallback();
      }

      if (!tenant) {
        console.error("[workforceScheduleRepo] missing tenantId");
        return [];
      }

      const { startDate, endDate } = resolveDateRange(params);

      const response = await fetch("/api/ax-cru/run", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({
          agent: "scheduler",
          entity: "runtime_assignment",
          action: "list_by_date_range",
          payload: {
            start_date: startDate,
            end_date: endDate,
          },
        }),
      });

      if (!response.ok) {
        const text = await response.text();
        console.error("[workforceScheduleRepo] response not ok", text);
        return [];
      }

      const json = (await response.json()) as {
        ok?: boolean;
        data?: {
          ok?: boolean;
          items?: SchedulerSlot[];
        };
        error?: {
          message?: string;
        };
      };

      if (!json.ok || !json.data?.ok) {
        console.error("[workforceScheduleRepo] response ok=false", json);
        return [];
      }

      const slots = Array.isArray(json.data.items) ? json.data.items : [];

      return slots.map((slot) =>
        normalizeShift(
          {
            assigned_worker_id: slot.worker_id ?? slot.assigned_worker_id,
            assigned_worker_label:
              slot.worker_label ?? slot.assigned_worker_label,
            outlet_id: slot.outlet_id,
            outlet_name: slot.outlet_name ?? slot.restaurant_name,
            date: slot.date,
            start: slot.start,
            end: slot.end,
            duration_hours: slot.duration_hours,
            status: slot.status,
            shift: slot.shift,
            remarks: slot.remarks,
          },
          {
            [slot.worker_id ?? slot.assigned_worker_id ?? ""]:
              slot.worker_name ?? "",
          },
        ),
      );
    } catch (error) {
      console.error("[workforceScheduleRepo] fetch error", error);
      return [];
    }
  },
};

/* ======================================================================
   src/lib/scheduler/projection/scheduleProjection.ts
   ====================================================================== */

import type { SchedulerBoardRow } from "@/components/scheduler/shared/boardProjection";

export type ScheduleProjectionRangeInput = {
  startDate: string;
  endDate: string;
  projectionMode?: "legacy" | "full";
};

export type ScheduleProjectionWorker = {
  worker_id?: string;
  worker_name?: string;
  worker_person_name?: string;
  worker_label?: string;
  worker_code?: string;
  employment_type?: string;
  active?: boolean | string;
  planning_label?: string;
  preferred_locations?: string[];
  skills?: string[];
};

export type ScheduleProjectionOutlet = {
  outlet_id?: string;
  outlet_name?: string;
  outlet_short_code?: string;
  restaurant_id?: string;
  restaurant_name?: string;
};

export type ScheduleProjectionState = {
  week?: {
    label?: string;
    week_start?: string;
    week_end?: string;
  };
  workers?: ScheduleProjectionWorker[];
  outlets?: ScheduleProjectionOutlet[];
  slots?: SchedulerBoardRow[];
  availability?: [];
};

type ScheduleProjectionApiResponse = {
  ok?: boolean;
  data?: {
    ok?: boolean;
    output_json?: {
      state?: ScheduleProjectionState;
    };
    error?: string;
  };
  error?: {
    code?: string;
    message?: string;
  };
};

function getScheduleProjectionErrorMessage(
  response: ScheduleProjectionApiResponse,
): string {
  return (
    response.error?.message ||
    response.data?.error ||
    "Unable to load schedule projection."
  );
}

export async function fetchScheduleProjectionByDateRange(
  input: ScheduleProjectionRangeInput,
): Promise<ScheduleProjectionState> {
  const startDate = input.startDate.trim();
  const endDate = input.endDate.trim();

  if (!startDate) {
    throw new Error("startDate is required for schedule_projection.read_range");
  }

  if (!endDate) {
    throw new Error("endDate is required for schedule_projection.read_range");
  }

  const response = await fetch("/api/ax-cru/run", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      agent: "scheduler",
      entity: "schedule_projection",
      action: "read_range",
      payload: {
        start_date: startDate,
        end_date: endDate,
        projection_mode: input.projectionMode ?? "legacy",
        mode: "init",
      },
    }),
  });

  const json = (await response.json()) as ScheduleProjectionApiResponse;

  if (!response.ok || !json.ok || !json.data?.ok) {
    throw new Error(getScheduleProjectionErrorMessage(json));
  }

  return json.data.output_json?.state ?? {};
}

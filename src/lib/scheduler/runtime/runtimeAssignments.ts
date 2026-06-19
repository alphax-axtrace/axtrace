export type RuntimeAssignmentRow = {
  pk?: string;
  sk?: string;

  id?: string;

  entity_type?: string;

  tenant?: string;
  tenant_id?: string;

  worker_id?: string;
  worker_name?: string;
  worker_code?: string;
  worker_label?: string;
  worker_person_name?: string;
  worker_phone?: string;

  employment_type?: string;

  date?: string;
  schedule_date?: string;

  week_start?: string;
  week_label?: string;

  outlet_id?: string;
  outlet_name?: string;
  outlet_short_code?: string;

  restaurant_id?: string;
  restaurant_name?: string;

  shift?: string;
  shift_id?: string;
  shift_name?: string;
  shift_label?: string;

  start?: string;
  end?: string;

  start_time?: string;
  end_time?: string;

  category?: string;
  status?: string;

  source?: string;
  mode?: string;

  remarks?: string;

  pay_rate?: number | string;
  pay_rate_source?: string;

  confirmation_status?: string;

  is_deleted?: boolean | string;
  deleted_at?: string;

  shift_date?: string;

  required_skill?: string | null;

  slot_id?: string;
  original_slot_id?: string;

  source_sk?: string;

  assignment_sk_legacy?: string;
  assignment_sk_v2?: string;

  ingest_type?: string;

  generated_by?: string;
  generation_type?: string;

  source_worker_id?: string;
  source_location_id?: string;

  source_availability_week?: string;
  source_availability_mode?: string;
  source_coverage_id?: string;

  explain_reason?: string;

  created_at?: string;
  updated_at?: string;
  published_at?: string;

  created_by?: string;
  updated_by?: string;
};

export type FetchRuntimeAssignmentsByWorkerDateInput = {
  workerId: string;
  date: string;
};

export type FetchRuntimeAssignmentsByWorkerDateResult = {
  items: RuntimeAssignmentRow[];
  count: number;
  refreshedAt?: string;
};

export type FetchRuntimeAssignmentsByDateRangeInput = {
  startDate: string;
  endDate: string;
};

export type FetchRuntimeAssignmentsByDateRangeResult = {
  items: RuntimeAssignmentRow[];
  count: number;
  refreshedAt?: string;
};

type RuntimeAssignmentApiResponse = {
  ok?: boolean;

  data?: {
    ok?: boolean;

    items?: RuntimeAssignmentRow[];

    count?: number;

    refreshed_at?: string;
  };

  error?: {
    code?: string;
    message?: string;
  };
};

function getRuntimeAssignmentErrorMessage(
  response: RuntimeAssignmentApiResponse,
): string {
  return response.error?.message || "Unable to refresh runtime assignments.";
}

export async function fetchRuntimeAssignmentsByWorkerDate(
  input: FetchRuntimeAssignmentsByWorkerDateInput,
): Promise<FetchRuntimeAssignmentsByWorkerDateResult> {
  const workerId = String(input.workerId || "").trim();
  const date = String(input.date || "").trim();
  if (!workerId) {
    throw new Error("workerId is required for list_by_worker_date");
  }

  if (!date) {
    throw new Error("date is required for list_by_worker_date");
  }

  const response = await fetch("/api/ax-cru/run", {
    method: "POST",

    headers: {
      "Content-Type": "application/json",
    },

    body: JSON.stringify({
      agent: "scheduler",

      entity: "runtime_assignment",

      action: "list_by_worker_date",

      payload: {
        worker_id: workerId,

        start_date: date,

        end_date: date,
      },
    }),
  });

  const json = (await response.json()) as RuntimeAssignmentApiResponse;

  if (!response.ok || !json.ok || !json.data?.ok) {
    throw new Error(getRuntimeAssignmentErrorMessage(json));
  }

  return {
    items: json.data.items ?? [],

    count: json.data.count ?? 0,

    refreshedAt: json.data.refreshed_at,
  };
}

export async function fetchRuntimeAssignmentsByDateRange(
  input: FetchRuntimeAssignmentsByDateRangeInput,
): Promise<FetchRuntimeAssignmentsByDateRangeResult> {
  const startDate = String(input.startDate || "").trim();
  const endDate = String(input.endDate || "").trim();

  if (!startDate) {
    throw new Error("startDate is required for read_range");
  }

  if (!endDate) {
    throw new Error("endDate is required for read_range");
  }

  const response = await fetch("/api/ax-cru/run", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      agent: "scheduler",
      entity: "runtime_assignment",
      action: "read_range",
      payload: {
        start_date: startDate,
        end_date: endDate,
      },
    }),
  });

  const json = (await response.json()) as RuntimeAssignmentApiResponse;

  if (!response.ok || !json.ok || !json.data?.ok) {
    throw new Error(getRuntimeAssignmentErrorMessage(json));
  }

  return {
    items: json.data.items ?? [],
    count: json.data.count ?? 0,
    refreshedAt: json.data.refreshed_at,
  };
}

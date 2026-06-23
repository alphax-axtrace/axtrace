/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/workspace/api/schedulerWorkspaceApi.ts

   PURPOSE
   ----------------------------------------------------------------------
   API helpers for Scheduler workspace.
   Encapsulates workspace backend calls without changing request or response
   contracts.

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-30 — Phase 2 (Workspace Refactor: API Extraction)
   - ADD: extracted workspace API calls from SchedulerWorkspaceView
   - KEEP: request/response contracts unchanged
   - IMPROVE: separate backend integration from UI logic

   2026-04-02 — Quick Add MVP
   - ADD: quick add scheduler API helper
   - ADD: scheduler recommendations API helper
   - KEEP: thin frontend API-first integration pattern
   - KEEP: request/response contracts explicit and typed

  2026-04-10 — Phase 4 (Dispatch Contract Boundary Clarification)
   - KEEP: schedulerWorkspaceApi as raw transport type owner for preview/send
   - CHANGE: move frontend primary dispatch contract ownership to workspace/dispatch
   - KEEP: no request/response contract changes at backend transport layer
   - IMPROVE: clarify boundary between raw API responses and normalized frontend dispatch contract

   ====================================================================== */

import type { SchedulerDemoOutputJson } from "@/components/scheduler/demo/runSchedulerDemo";

export type SchedulerRunResponse = {
  ok: boolean;
  tenant_id?: string;
  schedule_date?: string;
  week_label?: string;
  output_json?: SchedulerDemoOutputJson;
  reason?: string;
};

export type NotificationCandidate = {
  slotId: string;
  workerId: string;
  workerLabel: string;
  weekLabel: string;
  outlet: string;
  shift: string;
  day: string;
  start: string;
  end: string;
  timeLabel?: string;
};

export type PublishResponse = {
  ok: boolean;
  published: boolean;
  tenantId?: string | null;
  weekLabel?: string;
  summary?: {
    totalSlots: number;
    assignedSlots: number;
    unassignedSlots: number;
  };
  notificationCandidates?: NotificationCandidate[];
  reason?: string;
};

export type WhatsAppPreviewItem = {
  slot_id: string;
  worker_id: string;
  worker_name?: string;
  worker_phone?: string;
  restaurant_id?: string;
  restaurant_name?: string;
  date?: string;
  shift?: string;
  source_pk?: string;
  source_sk?: string;
  skip_reason?: string;
};

// RAW backend preview transport shape.
// Frontend UI should consume normalized contract from dispatchClient instead.
export type WhatsAppDispatchPreviewResponse = {
  ok: boolean;
  mode: "preview";
  tenant_id?: string;
  start_date?: string;
  end_date?: string;
  total_assignments: number;
  ready_to_send: number;
  skipped: number;
  items?: WhatsAppPreviewItem[];
  preview_items: WhatsAppPreviewItem[];
  skipped_items: WhatsAppPreviewItem[];
  error?: string;
};

// RAW backend send transport shape.
// Frontend UI should consume normalized contract from dispatchClient instead.
export type WhatsAppDispatchSendResponse = {
  ok: boolean;
  mode?: "send";
  tenant_id?: string;
  start_date?: string;
  end_date?: string;
  total_assignments?: number;
  sent?: number;
  failed?: number;
  skipped?: number;
  items?: WhatsAppPreviewItem[];
  sent_items?: Array<{
    slot_id: string;
    worker_id: string;
    worker_name?: string;
    worker_phone?: string;
    restaurant_name?: string;
    date?: string;
    shift?: string;
    dispatch_status?: string;
    skip_reason?: string;
  }>;
  failed_items?: Array<{
    slot_id: string;
    worker_id: string;
    worker_name?: string;
    reason?: string;
    dispatch_status?: string;
    skip_reason?: string;
  }>;
  skipped_items?: Array<{
    slot_id: string;
    worker_id: string;
    worker_name?: string;
    skip_reason?: string;
    dispatch_status?: string;
  }>;
  error?: string;
  reason?: string;
};

export type SchedulerQuickAddMode = "shift" | "off" | "discipline_issue";

export type SchedulerQuickAddRequest = {
  tenant_id: string;
  date: string;
  worker_id: string;
  worker_name: string;
  worker_label: string;
  worker_phone?: string;
  mode: "shift" | "off" | "discipline_issue";
  category?: string;
  outlet_id?: string;
  outlet_name?: string;
  start: string;
  end: string;
  remarks?: string;
  pay_rate?: number;
  pay_rate_source?: "worker_mdm" | "manual";
};

export type SchedulerQuickAddResponseItem = {
  id: string;
  sk?: string;
  source_sk?: string;
  original_slot_id?: string;
  slot_id: string;
  date: string;
  dow: number;
  start: string;
  end: string;
  shift: string;
  status: string;
  worker_id: string;
  worker_name: string;
  worker_label: string;
  outlet_id: string;
  outlet_name: string;
  remarks?: string;
  pay_rate?: string | number;
  pay_rate_source?: string;
  source?: string;
  category?: string;
};

export type SchedulerQuickAddResponse = {
  ok: boolean;
  item?: SchedulerQuickAddResponseItem;
  reason?: string;
};

export type SchedulerRecommendationItem = {
  pattern_type: "shift" | "standby" | "off" | "school" | "discipline_issue";
  outlet_id: string;
  outlet_name: string;
  start: string;
  end: string;
  shift: string;
  usage_count: number;
  last_used_at?: string;
  last_used_date?: string;
};

export type SchedulerRecommendationsResponse = {
  ok: boolean;
  items: SchedulerRecommendationItem[];
  reason?: string;
};
export type CopyPreviousWeekApiItem = {
  id: string;
  slot_id: string;
  date: string;
  dow: number;
  start: string;
  end: string;
  shift: string;
  status: string;
  outlet_id: string;
  outlet_name: string;
  worker_id: string;
  worker_name: string;
  worker_label: string;
  remarks?: string;
  source?: string;
};

export type CopyPreviousWeekApiResponse = {
  ok: boolean;
  copied: number;
  skipped: number;
  items?: CopyPreviousWeekApiItem[];
  reason?: string;
};
async function parseJsonResponse<T>(resp: Response): Promise<T> {
  return (await resp.json()) as T;
}

export async function runSchedulerApi(body: {
  tenant_id: string;
  tenant: string;
  schedule_date: string;
  date: string;
  start_date: string;
  end_date: string;
  week_label: string;
  mode: "auto_assign";
}): Promise<SchedulerRunResponse> {
  const resp = await fetch("/api/scheduler/run", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  return parseJsonResponse<SchedulerRunResponse>(resp);
}

export async function publishSchedulerApi(body: {
  appKey: "scheduler";
  tenant_id: string;
  tenant: string;
  schedule_date: string;
  date: string;
  week_label: string;
  outputJson: SchedulerDemoOutputJson;
}): Promise<PublishResponse> {
  const resp = await fetch("/api/scheduler/publish", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  return parseJsonResponse<PublishResponse>(resp);
}

export async function previewDispatchApi(body: {
  tenant_id: string;
  start_date: string;
  end_date: string;
  mode: "preview";
}): Promise<WhatsAppDispatchPreviewResponse> {
  const resp = await fetch("/api/messaging/dispatch/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  return parseJsonResponse<WhatsAppDispatchPreviewResponse>(resp);
}

export async function sendDispatchApi(body: {
  tenant_id: string;
  start_date: string;
  end_date: string;
  mode: "send";
}): Promise<WhatsAppDispatchSendResponse> {
  const resp = await fetch("/api/messaging/dispatch/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  return parseJsonResponse<WhatsAppDispatchSendResponse>(resp);
}

export async function quickAddSchedulerApi(
  body: SchedulerQuickAddRequest,
): Promise<SchedulerQuickAddResponse> {
  const resp = await fetch("/api/scheduler/quick-add", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  return parseJsonResponse<SchedulerQuickAddResponse>(resp);
}

export async function getSchedulerRecommendationsApi(params: {
  tenant_id: string;
  worker_id: string;
}): Promise<SchedulerRecommendationsResponse> {
  const query = new URLSearchParams({
    tenant_id: params.tenant_id,
    worker_id: params.worker_id,
  });

  const resp = await fetch(
    `/api/scheduler/recommendations?${query.toString()}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    },
  );

  return parseJsonResponse<SchedulerRecommendationsResponse>(resp);
}

export async function copyPreviousWeekSchedulerApi(body: {
  tenant_id: string;
  worker_id: string;
  target_week_start: string;
  source_week_start?: string;
}): Promise<CopyPreviousWeekApiResponse> {
  const resp = await fetch("/api/scheduler/copy-previous-week", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  return parseJsonResponse<CopyPreviousWeekApiResponse>(resp);
}
export type DeleteSlotApiResponse = {
  ok: boolean;
  slot_id?: string;
  deleted?: boolean;
  reason?: string;
};

export type RuntimeDeleteStatusResponse = {
  ok: boolean;
  is_deleted?: boolean;
};

export async function deleteSlotSchedulerApi(body: {
  tenant_id: string;
  slot_id: string;
  actor?: string;
  delete_reason?: string;
  start_date?: string;
  end_date?: string;
}): Promise<DeleteSlotApiResponse> {
  const resp = await fetch("/api/scheduler/delete-slot", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const result = await parseJsonResponse<DeleteSlotApiResponse>(resp);

  return result;
}

export async function updateRuntimeDeleteStatus(input: {
  tenant_id: string;
  pk: string;
  sk: string;
  is_deleted: true;
  delete_reason?: string;
}): Promise<RuntimeDeleteStatusResponse> {
  const isLocalhost =
    typeof window !== "undefined" &&
    (window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1");

  const requestUrl =
    isLocalhost && input.tenant_id
      ? `/api/ax-cru/run?dev_host=${encodeURIComponent(
          `${input.tenant_id}.axtrace.ai`,
        )}`
      : "/api/ax-cru/run";

  const response = await fetch(requestUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      agent: "scheduler",
      entity: "runtime_assignment",
      action: "update_delete_status",
      payload: {
        pk: input.pk,
        sk: input.sk,
        is_deleted: true,
        delete_reason: input.delete_reason ?? "runtime_quick_delete",
      },
    }),
  });

  const json = await response.json();

  return {
    ok: response.ok && json?.ok === true && json?.data?.ok === true,

    is_deleted: json?.data?.is_deleted,
  };
}

export type RuntimeAssignmentItem = Record<string, unknown>;

export type RuntimeUpdateAssignmentResponse = {
  assignment_update_mode?: "in_place" | "move_create";
  previous_worker_id?: string;
  new_worker_id?: string;
  previous_sk?: string;

  ok: boolean;
  mode?: "in_place" | "move_create";
  pk?: string;
  sk?: string;
  old_pk?: string;
  old_sk?: string;
  new_pk?: string;
  new_sk?: string;
  item?: RuntimeAssignmentItem;
  reason?: string;
};

export async function updateRuntimeAssignment(input: {
  tenant_id: string;
  pk: string;
  sk: string;
  worker_id: string;
  worker_name: string;
  worker_label: string;
  remarks?: string;
  start?: string;
  end?: string;
  shift?: string;
  outlet_id?: string;
  outlet_name?: string;
  pay_rate?: number;
  pay_rate_source?: "MDM" | "MANUAL";
  clear_pay_rate?: boolean;
  category?: string;
  status?: string;
}): Promise<RuntimeUpdateAssignmentResponse> {
  const isLocalhost =
    typeof window !== "undefined" &&
    (window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1");

  const requestUrl =
    isLocalhost && input.tenant_id
      ? `/api/ax-cru/run?dev_host=${encodeURIComponent(
          `${input.tenant_id}.axtrace.ai`,
        )}`
      : "/api/ax-cru/run";

  const response = await fetch(requestUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      agent: "scheduler",
      entity: "runtime_assignment",
      action: "update_assignment",
      payload: {
        pk: input.pk,
        sk: input.sk,
        worker_id: input.worker_id,
        worker_name: input.worker_name,
        worker_label: input.worker_label,
        remarks: input.remarks,
        start: input.start,
        end: input.end,
        shift: input.shift,
        outlet_id: input.outlet_id,
        outlet_name: input.outlet_name,
        pay_rate: input.pay_rate,
        pay_rate_source: input.pay_rate_source,
        clear_pay_rate: input.clear_pay_rate,
        category: input.category,
        status: input.status,
      },
    }),
  });

  const json = await response.json();

  if (!response.ok || json?.ok !== true || json?.data?.ok !== true) {
    return {
      ok: false,
      reason:
        json?.data?.reason ||
        json?.error?.message ||
        "Failed to update runtime assignment",
    };
  }

  return {
    ok: true,
    mode: json.data.mode,
    pk: json.data.pk,
    sk: json.data.sk,
    old_pk: json.data.old_pk,
    old_sk: json.data.old_sk,
    new_pk: json.data.new_pk,
    new_sk: json.data.new_sk,
    item:
      json.data.item && typeof json.data.item === "object"
        ? (json.data.item as RuntimeAssignmentItem)
        : undefined,
    assignment_update_mode: json.data.assignment_update_mode,
    previous_worker_id: json.data.previous_worker_id,
    new_worker_id: json.data.new_worker_id,
    previous_sk: json.data.previous_sk,
  };
}
/* =========================================================
   Runtime Shift Amend
   ========================================================= */

export type AmendRuntimeShiftResult = {
  ok: boolean;
  item?: SchedulerQuickAddResponseItem;
  reason?: string;
};

export async function amendRuntimeShift(args: {
  oldShiftId: string;
  quickAddBody: Parameters<typeof quickAddSchedulerApi>[0];
}): Promise<AmendRuntimeShiftResult> {
  const deleteResult = await deleteSlotSchedulerApi({
    tenant_id: args.quickAddBody.tenant_id,
    slot_id: args.oldShiftId,
    actor: "runtime_workspace",
    start_date: args.quickAddBody.date,
    end_date: args.quickAddBody.date,
    delete_reason: "runtime_shift_amend",
  });

  if (!deleteResult.ok) {
    return {
      ok: false,
      reason: deleteResult.reason || "Failed to remove old runtime shift",
    };
  }

  return quickAddSchedulerApi(args.quickAddBody);
}

export type RuntimeDateRangeResponse = {
  ok: boolean;
  items: unknown[];
  count?: number;
  refreshed_at?: string;
};

export async function fetchRuntimeRowsForWorkerDate(input: {
  tenant_id: string;
  worker_id: string;
  date: string;
}): Promise<{
  ok: boolean;
  items: unknown[];
  count?: number;
  refreshed_at?: string;
}> {
  const isLocalhost =
    typeof window !== "undefined" &&
    (window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1");

  const requestUrl =
    isLocalhost && input.tenant_id
      ? `/api/ax-cru/run?dev_host=${encodeURIComponent(
          `${input.tenant_id}.axtrace.ai`,
        )}`
      : "/api/ax-cru/run";

  const response = await fetch(requestUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      agent: "scheduler",
      entity: "runtime_assignment",
      action: "list_by_worker_date",
      payload: {
        worker_id: input.worker_id,
        date: input.date,
        start_date: input.date,
        end_date: input.date,
      },
    }),
  });

  const json = (await response.json()) as {
    ok?: boolean;
    data?: {
      ok?: boolean;
      items?: unknown[];
      count?: number;
      refreshed_at?: string;
    };
    error?: {
      message?: string;
    };
  };

  if (!response.ok || !json.ok || !json.data?.ok) {
    return {
      ok: false,
      items: [],
    };
  }

  return {
    ok: true,
    items: (json.data.items ?? []).map((item) => {
      const obj = item as Record<string, unknown> & {
        confirmation_status?: string;
      };

      return {
        ...obj,
        confirmation_status: obj.confirmation_status ?? "CONFIRMED",
      };
    }),
    count: json.data.count,
    refreshed_at: json.data.refreshed_at,
  };
}

export async function fetchRuntimeRowsForDateRange(input: {
  tenant_id: string;
  start_date: string;
  end_date: string;
  worker_ids?: string[];
  outlet_ids?: string[];
}): Promise<RuntimeDateRangeResponse> {
  const isLocalhost =
    typeof window !== "undefined" &&
    (window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1");

  const requestUrl =
    isLocalhost && input.tenant_id
      ? `/api/ax-cru/run?dev_host=${encodeURIComponent(
          `${input.tenant_id}.axtrace.ai`,
        )}`
      : "/api/ax-cru/run";

  const response = await fetch(requestUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      agent: "scheduler",
      entity: "runtime_assignment",
      action: "list_by_date_range",
      payload: {
        start_date: input.start_date,
        end_date: input.end_date,
        worker_ids: input.worker_ids,
        outlet_ids: input.outlet_ids,
      },
    }),
  });

  const json = (await response.json()) as {
    ok?: boolean;
    data?: {
      ok?: boolean;
      items?: unknown[];
      count?: number;
      refreshed_at?: string;
    };
  };

  if (!response.ok || !json.ok || !json.data?.ok) {
    return {
      ok: false,
      items: [],
    };
  }

  return {
    ok: true,
    items: json.data.items ?? [],
    count: json.data.count,
    refreshed_at: json.data.refreshed_at,
  };
}

export async function updateRuntimeConfirmationStatus(input: {
  tenant_id: string;
  pk: string;
  sk: string;
  confirmation_status: "CONFIRMED" | "NOT_CONFIRMED";
}): Promise<{
  ok: boolean;
  confirmation_status?: string;
}> {
  const isLocalhost =
    typeof window !== "undefined" &&
    (window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1");

  const requestUrl =
    isLocalhost && input.tenant_id
      ? `/api/ax-cru/run?dev_host=${encodeURIComponent(
          `${input.tenant_id}.axtrace.ai`,
        )}`
      : "/api/ax-cru/run";

  const response = await fetch(requestUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      agent: "scheduler",
      entity: "runtime_assignment",
      action: "update_confirmation_status",
      payload: {
        pk: input.pk,
        sk: input.sk,
        confirmation_status: input.confirmation_status,
      },
    }),
  });

  const json = await response.json();

  return {
    ok: response.ok && json?.ok === true && json?.data?.ok === true,

    confirmation_status: json?.data?.confirmation_status,
  };
}

export type PrepopulateWeekScheduleApiResponse = {
  ok: boolean;
  generated?: number;
  fixed_worker_assignments?: number;
  misc_crew_assignments?: number;
  generation_run_id?: string;
  reason?: string;
};

type PrepopulateWeekScheduleAxCruResponse = {
  ok?: boolean;
  data?: {
    ok?: boolean;
    generated_count?: number;
    fixed_worker_count?: number;
    misc_crew_count?: number;
    generation_run_id?: string;
    reason?: string;
  };
  error?: {
    message?: string;
  };
};

export async function prepopulateWeekScheduleApi(input: {
  tenant_id: string;
  target_week_start: string;
}): Promise<PrepopulateWeekScheduleApiResponse> {
  const isLocalhost =
    typeof window !== "undefined" &&
    (window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1");

  const requestUrl =
    isLocalhost && input.tenant_id
      ? `/api/ax-cru/run?dev_host=${encodeURIComponent(
          `${input.tenant_id}.axtrace.ai`,
        )}`
      : "/api/ax-cru/run";

  const response = await fetch(requestUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      agent: "scheduler",
      entity: "schedule_generation",
      action: "prepopulate.week",
      payload: {
        input: {
          target_week_start: input.target_week_start,
        },
      },
    }),
  });

  const json = (await response.json()) as PrepopulateWeekScheduleAxCruResponse;

  if (!response.ok || json.ok !== true || json.data?.ok !== true) {
    return {
      ok: false,
      reason:
        json.data?.reason ||
        json.error?.message ||
        "Failed to prepopulate week schedule",
    };
  }

  return {
    ok: true,
    generated: json.data.generated_count,
    fixed_worker_assignments: json.data.fixed_worker_count,
    misc_crew_assignments: json.data.misc_crew_count,
    generation_run_id: json.data.generation_run_id,
    reason: json.data.reason,
  };
}

export async function undoPrepopulateWeekScheduleApi(input: {
  tenant_id: string;
  generation_run_id: string;
}): Promise<{
  ok: boolean;
  rollback_count?: number;
  skipped_count?: number;
  generation_run_id?: string;
  status?: string;
  reason?: string;
}> {
  const isLocalhost =
    typeof window !== "undefined" &&
    (window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1");

  const requestUrl =
    isLocalhost && input.tenant_id
      ? `/api/ax-cru/run?dev_host=${encodeURIComponent(
          `${input.tenant_id}.axtrace.ai`,
        )}`
      : "/api/ax-cru/run";

  const response = await fetch(requestUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      agent: "scheduler",
      entity: "schedule_generation",
      action: "prepopulate.rollback",
      payload: {
        input: {
          generation_run_id: input.generation_run_id,
        },
      },
    }),
  });

  const json = (await response.json()) as {
    ok?: boolean;
    data?: {
      ok?: boolean;
      rollback_count?: number;
      skipped_count?: number;
      generation_run_id?: string;
      status?: string;
      reason?: string;
    };
    error?: {
      message?: string;
    };
  };

  if (!response.ok || json.ok !== true || json.data?.ok !== true) {
    return {
      ok: false,
      reason:
        json.data?.reason ||
        json.error?.message ||
        "Failed to undo auto assign schedule",
    };
  }

  return {
    ok: true,
    rollback_count: json.data.rollback_count,
    skipped_count: json.data.skipped_count,
    generation_run_id: json.data.generation_run_id,
    status: json.data.status,
    reason: json.data.reason,
  };
}

function getSchedulerWeekStartFromDate(date: string): string {
  const value = new Date(`${date}T00:00:00`);

  if (Number.isNaN(value.getTime())) {
    return date;
  }

  const day = value.getDay();
  const offset = day === 0 ? -6 : 1 - day;

  value.setDate(value.getDate() + offset);

  return value.toISOString().slice(0, 10);
}

export async function fetchAvailabilityRowsForWorkerDate(input: {
  tenant_id: string;
  worker_id: string;
  date: string;
}): Promise<{
  ok: boolean;
  items: unknown[];
  count?: number;
  refreshed_at?: string;
}> {
  const isLocalhost =
    typeof window !== "undefined" &&
    (window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1");

  const requestUrl =
    isLocalhost && input.tenant_id
      ? `/api/ax-cru/run?dev_host=${encodeURIComponent(
          `${input.tenant_id}.axtrace.ai`,
        )}`
      : "/api/ax-cru/run";

  const response = await fetch(requestUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      agent: "scheduler",
      entity: "workforce_availability",
      action: "view_by_worker",
      payload: {
        worker_id: input.worker_id,
        week_start: getSchedulerWeekStartFromDate(input.date),
      },
    }),
  });

  const json = await response.json();

  if (!response.ok || !json?.ok) {
    return {
      ok: false,
      items: [],
    };
  }

  return {
    ok: true,
    items: json?.data?.item ? [json.data.item] : [],
    count: json?.data?.count,
    refreshed_at: json?.data?.refreshed_at,
  };
}

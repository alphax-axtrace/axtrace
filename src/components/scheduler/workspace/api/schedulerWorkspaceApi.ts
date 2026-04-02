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
  start?: string;
  end?: string;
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

export type WhatsAppDispatchPreviewResponse = {
  ok: boolean;
  mode: "preview";
  tenant_id?: string;
  start_date?: string;
  end_date?: string;
  total_assignments: number;
  ready_to_send: number;
  skipped: number;
  preview_items: WhatsAppPreviewItem[];
  skipped_items: WhatsAppPreviewItem[];
  error?: string;
};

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
  sent_items?: Array<{
    slot_id: string;
    worker_id: string;
    worker_name?: string;
    worker_phone?: string;
    restaurant_name?: string;
    date?: string;
    shift?: string;
  }>;
  failed_items?: Array<{
    slot_id: string;
    worker_id: string;
    worker_name?: string;
    reason?: string;
  }>;
  skipped_items?: Array<{
    slot_id: string;
    worker_id: string;
    worker_name?: string;
    skip_reason?: string;
  }>;
  error?: string;
  reason?: string;
};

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

  return (await resp.json()) as SchedulerRunResponse;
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

  return (await resp.json()) as PublishResponse;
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

  return (await resp.json()) as WhatsAppDispatchPreviewResponse;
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

  return (await resp.json()) as WhatsAppDispatchSendResponse;
}
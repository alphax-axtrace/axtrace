/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/workspace/dispatch/dispatchTypes.ts

   PURPOSE
   ----------------------------------------------------------------------
   Centralized dispatch-related types for scheduler workspace notify/respond
   flows.

   Phase 1 goal:
   - keep SchedulerWorkspaceView thinner
   - centralize request / response contracts
   - centralize mapping inputs / outputs
   - preserve existing API route contracts

   CHANGELOG
   ----------------------------------------------------------------------
   - Added shared notify/respond request types
   - Added normalized client response types
   - Added mapper-facing candidate models

   2026-04-09 — Phase 2 (Dispatch Evolution)
   - ADD: generic dispatch slot source type for JobSlot-like mapper inputs
   - ADD: legacy respond request item type for preserved /api/scheduler/respond contract
   - ADD: frontend-only DispatchIntent type for notify / preview / send orchestration
   - ADD: mapper input type for intent -> notify candidates transformation
   - ADD: shared preview/send request types for dispatch client entry points
   - REMOVE: duplicate preview/send response types from dispatchTypes
   - CHANGE: reserve dispatchTypes for intent, request, and shared dispatch contracts only
   - KEEP: existing notify/respond backend contracts unchanged
   - KEEP: preview/send raw response ownership in schedulerWorkspaceApi
   ====================================================================== */

export type DispatchResponseStatus =
  | "accepted"
  | "rejected"
  | "no_response"
  | "confirmed";

export type DispatchMode = "preview" | "send";
export type DispatchScope = "single_slot" | "worker_batch";

export type NotifyCandidate = {
  slot_id: string;
  worker_id: string;
  worker_name?: string;
  phone?: string;
  phone_override?: string;
  date?: string;
  start?: string;
  end?: string;
  outlet_code?: string;
  outlet_name?: string;
};

export type NotifyRequest = {
  tenant_id: string;
  mode?: DispatchMode;
  candidates: NotifyCandidate[];
};

export type NotifyApiSuccess = {
  ok: true;
  sent?: number;
  failed?: number;
  skipped?: number;
  reason?: undefined;
};

export type NotifyApiFailure = {
  ok: false;
  sent?: number;
  failed?: number;
  skipped?: number;
  reason: string;
};

export type NotifyApiResponse = NotifyApiSuccess | NotifyApiFailure;

export type RespondRequest = {
  tenant_id: string;
  slot_ids: string[];
  response: DispatchResponseStatus;
};

export type RespondApiSuccess = {
  ok: true;
  updated?: number;
  reason?: undefined;
};

export type RespondApiFailure = {
  ok: false;
  updated?: number;
  reason: string;
};

export type RespondApiResponse = RespondApiSuccess | RespondApiFailure;

export type DispatchClientResult = {
  ok: boolean;
  reason?: string;
};

export type WorkerLite = {
  id: string;
  name?: string;
  phone?: string;
};

export type SlotLite = {
  id: string;
  date?: string;
  start?: string;
  end?: string;
  outlet_code?: string;
  outlet_name?: string;
  worker_id?: string | null;
  worker_name?: string | null;
  phone?: string | null;
};

export type DispatchSlotSource = {
  id: string;
  start?: string | null;
  end?: string | null;
  [key: string]: unknown;
};

export type BuildNotifyCandidatesInput = {
  slots: SlotLite[];
  worker?: WorkerLite | null;
  phoneOverride?: string;
};

export type BuildNotifyCandidatesBySlotIdsInput = {
  slotIds: string[];
  allSlots: SlotLite[];
  worker?: WorkerLite | null;
  phoneOverride?: string;
};

export type DispatchIntent = {
  tenant_id: string;
  slot_ids: string[];
  dispatch_scope: DispatchScope;
  mode?: DispatchMode;
  options?: {
    phone_override?: string;
    start_date?: string;
    end_date?: string;
  };
};

export type BuildNotifyCandidatesFromIntentInput = {
  intent: DispatchIntent;
  allSlots: SlotLite[];
  worker?: WorkerLite | null;
};

export type BatchNotifyGroup = {
  worker_id: string;
  worker_name?: string;
  phone?: string;
  slot_ids: string[];
  candidates: NotifyCandidate[];
};

export type GroupCandidatesByWorkerInput = {
  candidates: NotifyCandidate[];
};

export type LegacyRespondRequestItem = {
  slotId?: string;
  source_pk: string;
  source_sk: string;
  dispatch_status: "accepted" | "rejected";
};

export type BuildLegacyRespondRequestsInput = {
  slotIds: string[];
  allSlots: DispatchSlotSource[];
  action: "accepted" | "rejected";
};

export type DispatchPreviewRequest = {
  tenant_id: string;
  start_date: string;
  end_date: string;
  mode: "preview";
};

export type DispatchSendRequest = {
  tenant_id: string;
  start_date: string;
  end_date: string;
  mode: "send";
};
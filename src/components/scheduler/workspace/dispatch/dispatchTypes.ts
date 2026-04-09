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

   2026-04-09 — Phase 2 (Dispatch Mapper Boundary Hardening)
   - ADD: legacy respond request item type for preserved /api/scheduler/respond contract
   - ADD: mapper input type for building legacy respond requests from slot ids
   - ADD: generic dispatch slot source type for JobSlot -> SlotLite mapping
   - KEEP: existing notify/respond API contracts unchanged

   2026-04-09 — Phase 2 (Dispatch Intent Introduction)
   - ADD: frontend-only DispatchIntent type for notify orchestration
   - ADD: mapper input type for intent -> notify candidates transformation
   - KEEP: existing notify API payload unchanged

   2026-04-09 — Phase 2 (Dispatch Client Unification)
   - ADD: intent support for preview/send mode orchestration
   - ADD: shared preview/send request and response types for dispatch client
   - KEEP: backend preview/send contracts unchanged
   ====================================================================== */

export type DispatchResponseStatus =
    | "accepted"
    | "rejected"
    | "no_response"
    | "confirmed";

export type DispatchMode = "preview" | "send";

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

export type DispatchScope = "single_slot" | "worker_batch";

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

export type DispatchPreviewResponse = {
  ok: boolean;
  mode: "preview";
  tenant_id?: string;
  start_date?: string;
  end_date?: string;
  total_assignments: number;
  ready_to_send: number;
  skipped: number;
  preview_items: Array<Record<string, unknown>>;
  skipped_items: Array<Record<string, unknown>>;
  error?: string;
};

export type DispatchSendResponse = {
  ok: boolean;
  mode?: "send";
  tenant_id?: string;
  start_date?: string;
  end_date?: string;
  total_assignments?: number;
  sent?: number;
  failed?: number;
  skipped?: number;
  sent_items?: Array<Record<string, unknown>>;
  failed_items?: Array<Record<string, unknown>>;
  skipped_items?: Array<Record<string, unknown>>;
  error?: string;
  reason?: string;
};
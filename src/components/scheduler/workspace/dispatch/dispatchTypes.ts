/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/workspace/dispatch/dispatchTypes.ts

   PURPOSE
   ----------------------------------------------------------------------
   Centralized dispatch-related types for scheduler workspace notify/respond
   flows.

   This file now defines:
   - frontend dispatch intent contract
   - normalized frontend-consumed dispatch contract
   - raw request shapes used by dispatch client
   - mapper-facing slot and worker adapter types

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

   2026-04-10 — Phase 4 (Contract-Driven Dispatch Primary)
   - ADD: normalized frontend dispatch item contract
   - ADD: normalized frontend dispatch preview contract
   - ADD: normalized frontend dispatch send contract
   - ADD: normalized frontend dispatch respond contract
   - ADD: unified frontend display/actionability fields derived from backend contract
   - KEEP: legacy respond request item for compatibility boundary only

   2026-04-11
    - ALIGN: update `FrontendSlotDispatchView` to use contract-native `allowed_actions`
    - REMOVE: legacy boolean action fields (`can_notify`, `can_accept`, `can_reject`) from frontend dispatch view type
    - KEEP: dispatch display state and blocked reason contract unchanged

   2026-04-13 — Phase 1 state-model lock
   - REMOVE: legacy frontend-only display states that no longer exist in the hardened lifecycle model
   - ENFORCE: display_state union now represents current assignment truth only
   - KEEP: sendable / pending / accepted / unknown as the only valid frontend display states

   2026-04-17 — Phase 2 preview-contract alignment
    - ADD: preview_items to FrontendDispatchPreview for backend preview worker summaries
    - ADD: skipped_items to FrontendDispatchPreview for backend preview skipped worker groups
    - KEEP: legacy items[] field for backward compatibility with existing preview consumers
    - ALIGN: frontend preview type with current /api/messaging/dispatch/send preview response contract

    2026-05-08
    - ADD: manual_review display state for Pilot v1 runtime lifecycle
    - KEEP: existing sendable/pending/accepted/retrying states unchanged
    - ALIGN: frontend display contract with backend runtime_state projection
    - RESULT: frontend can render supervisor follow-up runtime state safely
    - ALIGN: previewDispatchAssignments can now accept worker_ids / overrides through DispatchPreviewRequest
    - KEEP: existing /api/messaging/dispatch/send preview endpoint unchanged
    - KEEP: existing batch preview behavior unchanged when worker_ids is omitted
    - RESULT: single worker preview can use the same backend runtime preview contract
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

  // 🔥 ADD THIS (CRITICAL)
  source_pk?: string;
  source_sk?: string;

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
  items?: RawDispatchItem[];
  reason?: undefined;
};

export type NotifyApiFailure = {
  ok: false;
  sent?: number;
  failed?: number;
  skipped?: number;
  items?: RawDispatchItem[];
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
  results?: RawDispatchRespondResult[];
  reason?: undefined;
};

export type RespondApiFailure = {
  ok: false;
  updated?: number;
  results?: RawDispatchRespondResult[];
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
  date: string;
  source_pk?: string;
  source_sk?: string;
  start: string;
  end: string;
  outlet_code?: string;
  outlet_name?: string;
  worker_id?: string;
  worker_name?: string;
  phone?: string;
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
  slotId: string;
  tenant_id: string;
  source_pk: string;
  source_sk: string;
  dispatch_status: "accepted" | "rejected";
};

export type BuildLegacyRespondRequestsInput = {
  slotIds: string[];
  allSlots: Array<Record<string, unknown> & { id: string }>;
  action: "accepted" | "rejected";
  tenantId: string;
};

export type DispatchPreviewRequest = {
  tenant_id: string;
  start_date: string;
  end_date: string;
  mode: "preview";

  // ADDITIVE: optional worker scope for single-worker weekly preview.
  worker_ids?: string[];

  // ADDITIVE: optional phone override preview.
  overrides?: Record<string, string>;
};

export type DispatchSendRequest = {
  tenant_id: string;
  start_date: string;
  end_date: string;
  mode: "preview" | "send";

  // ADDITIVE: optional worker scope for single-worker weekly dispatch/send.
  // When omitted, backend keeps existing week-level batch behavior.
  worker_ids?: string[];

  // ADDITIVE: optional phone override map for dispatch/send.
  // Backend already supports this via payload.overrides.
  overrides?: Record<string, string>;
};

export type RawDispatchItem = {
  slot_id?: string;
  worker_id?: string;
  worker_name?: string;
  worker_phone?: string;
  restaurant_id?: string;
  restaurant_name?: string;
  date?: string;
  shift?: string;
  source_pk?: string;
  source_sk?: string;
  dispatch_status?: string;
  worker_response?: string;
  response_status?: string;
  skip_reason?: string;
  is_off?: boolean;
};

export type RawDispatchRespondResult = {
  slot_id?: string;
  worker_id?: string;
  status?: string;
};

export type FrontendDispatchDisplayState =
  | "sendable"
  | "pending"
  | "accepted"
  | "retrying"

  // ADDITIVE: Pilot v1 runtime supervisor follow-up state
  | "manual_review"

  | "unknown";

export type FrontendDispatchAction =
  | "notify"
  | "accept"
  | "reject"
  | "preview"
  | "send";

export type FrontendDispatchItem = {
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
  is_off: boolean;

  raw_dispatch_status: string;
  raw_worker_response?: string;
  raw_response_status?: string;
  raw_skip_reason?: string;

  display_state: FrontendDispatchDisplayState;
  blocked_reason?: string;
  allowed_actions: FrontendDispatchAction[];

  attempt_count?: number;
  latest_attempt_no?: number;
};

export type FrontendDispatchPreview = {
  ok: boolean;
  mode: "preview";
  tenant_id: string;
  start_date: string;
  end_date: string;
  total_assignments: number;
  ready_to_send: number;
  skipped: number;
  items: FrontendDispatchItem[];

  preview_items?: Array<Record<string, unknown>>;
  skipped_items?: Array<Record<string, unknown>>;

  reason?: string;
};

export type FrontendDispatchSend = {
  ok: boolean;
  mode: "send";
  tenant_id: string;
  start_date: string;
  end_date: string;
  sent: number;
  failed: number;
  skipped: number;
  items: FrontendDispatchItem[];
  reason?: string;
};

export type FrontendDispatchRespondResult = {
  slot_id: string;
  worker_id: string;
  display_state: FrontendDispatchDisplayState;
  raw_status: string;
};

export type FrontendDispatchRespond = {
  ok: boolean;
  results: FrontendDispatchRespondResult[];
  reason?: string;
};

export type FrontendDispatchOperationResult = {
  ok: boolean;
  request_id: string;
  sent: number;
  failed: number;
  skipped: number;
  reason?: string;
  items: FrontendDispatchItem[];
};

export type FrontendSlotDispatchView = {
  slot_id: string;
  display_state: FrontendDispatchDisplayState;
  blocked_reason?: string;
  allowed_actions: FrontendDispatchAction[];
  attempt_count?: number;
  latest_attempt_no?: number;
};
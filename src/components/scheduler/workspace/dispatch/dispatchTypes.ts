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
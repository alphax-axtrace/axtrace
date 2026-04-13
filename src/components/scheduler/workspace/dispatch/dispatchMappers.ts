/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/workspace/dispatch/dispatchMappers.ts

   PURPOSE
   ----------------------------------------------------------------------
   Pure mapping helpers for scheduler dispatch flows.

   These helpers:
   - normalize workspace slot data
   - build notify candidates from workspace slot data
   - keep mapping logic out of SchedulerWorkspaceView
   - do not perform fetch / persistence / UI orchestration

   CHANGELOG
   ----------------------------------------------------------------------
   - Added notify candidate builders
   - Added batch grouping helpers
   - Added slot selection helpers

   2026-04-09 — Phase 2 (Dispatch Mapper Boundary Hardening)
   - ADD: JobSlot-like source -> SlotLite mapping helper
   - ADD: batch mapping helper for workspace slot collections
   - ADD: legacy respond request builder for preserved respond API contract
   - KEEP: pure-function-only dispatch mapping boundary

   2026-04-09 — Phase 2 (Dispatch Intent Introduction)
   - ADD: intent-based notify mapping entry (buildNotifyCandidatesFromIntent)
   - KEEP: existing slot-id-based mapping for backward-compatible internal usage

   2026-04-10 — Phase 4 (Contract-Driven Dispatch Primary)
   - KEEP: legacy respond request construction inside mapper boundary only
   - CHANGE: keep UI unaware of legacy storage payload details

   2026-04-11
   - ALIGN: make `buildSlotDispatchView` return contract-native dispatch view shape
   - REMOVE: mapper-level legacy boolean action derivation (`can_notify`, `can_accept`, `can_reject`)
   - CHANGE: preserve `allowed_actions` as the single frontend actionability source
   - KEEP: legacy respond request construction unchanged
   - KEEP: notify candidate mapping behavior unchanged

   2026-04-12
   - FIX: stop frontend from overriding backend-provided display_state
   - FIX: stop frontend from re-deriving allowed_actions from local assumptions
   - ALIGN: treat backend dispatch contract as single source of truth
   
   2026-04-13 — Phase 2 FINAL (Dispatch Contract Enforcement)
   - REMOVE: frontend derivation of legacy display_state values from raw_dispatch_status
   - REMOVE: mapper support for rejected / skipped / ignored / already_dispatched states
   - CHANGE: restrict display_state fallback to sendable / pending / accepted only
   - REMOVE: mapper-level blocked_reason derivation from display_state
   - ALIGN: treat backend dispatch contract as single source of truth
   - HARDEN: prevent frontend/backend state divergence in dispatch mapping
   ====================================================================== */

import type {
  BatchNotifyGroup,
  BuildLegacyRespondRequestsInput,
  BuildNotifyCandidatesBySlotIdsInput,
  BuildNotifyCandidatesFromIntentInput,
  BuildNotifyCandidatesInput,
  DispatchSlotSource,
  FrontendDispatchAction,
  FrontendDispatchDisplayState,
  FrontendSlotDispatchView,
  GroupCandidatesByWorkerInput,
  LegacyRespondRequestItem,
  NotifyCandidate,
  SlotLite,
} from "./dispatchTypes";

function normalizePhone(phone?: string | null): string | undefined {
  const value = (phone || "").trim();
  return value ? value : undefined;
}

function normalizeText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function toRecord(value: unknown): Record<string, unknown> {
  return (value ?? {}) as Record<string, unknown>;
}

function indexSlotsById<T extends { id: string }>(slots: T[]): Map<string, T> {
  return new Map(slots.map((slot) => [slot.id, slot]));
}

export function pickSlotsByIds(slotIds: string[], allSlots: SlotLite[]): SlotLite[] {
  const byId = indexSlotsById(allSlots);

  return slotIds
    .map((id) => byId.get(id))
    .filter((slot): slot is SlotLite => Boolean(slot));
}

export function toDispatchSlotLite(slot: DispatchSlotSource): SlotLite {
  const record = toRecord(slot);

  return {
    id: normalizeText(slot.id),
    date: normalizeText(record["date"]),

    source_pk:
      normalizeText(record["source_pk"]) ||
      normalizeText(record["pk"]),

    source_sk:
      normalizeText(record["source_sk"]) ||
      normalizeText(record["sk"]),

    start: normalizeText(record["start"]) || normalizeText(slot.start),
    end: normalizeText(record["end"]) || normalizeText(slot.end),

    outlet_code:
      normalizeText(record["outlet_code"]) ||
      normalizeText(record["outletCode"]),

    outlet_name:
      normalizeText(record["outlet_name"]) ||
      normalizeText(record["restaurant_name"]) ||
      normalizeText(record["restaurantName"]),

    worker_id:
      normalizeText(record["assigned_worker_id"]) ||
      normalizeText(record["worker_id"]),

    worker_name:
      normalizeText(record["assigned_worker_name"]) ||
      normalizeText(record["worker_name"]) ||
      normalizeText(record["assigned_worker_label"]) ||
      normalizeText(record["worker_label"]),

    phone:
      normalizeText(record["assigned_worker_phone"]) ||
      normalizeText(record["worker_phone"]) ||
      normalizeText(record["phone"]),
  };
}

export function buildDispatchSlotLiteList(
  slots: DispatchSlotSource[]
): SlotLite[] {
  return slots
    .filter((slot) => Boolean(normalizeText(slot?.id)))
    .map((slot) => toDispatchSlotLite(slot));
}

export function buildNotifyCandidates(
  input: BuildNotifyCandidatesInput
): NotifyCandidate[] {
  const { slots, worker, phoneOverride } = input;

  const workerId = worker?.id?.trim();
  const workerName = worker?.name?.trim();
  const overridePhone = normalizePhone(phoneOverride);
  const workerPhone = normalizePhone(worker?.phone);

  return slots
    .filter((slot) => Boolean(slot?.id))
    .map((slot) => {
      const slotPhone = normalizePhone(slot.phone);
      const slotWorkerId =
        workerId || (slot.worker_id ? String(slot.worker_id).trim() : "");
      const slotWorkerName = workerName || slot.worker_name || undefined;

      return {
        slot_id: slot.id,
        worker_id: slotWorkerId,
        worker_name: slotWorkerName,
        phone: overridePhone || workerPhone || slotPhone,
        phone_override: overridePhone,

        // 🔥 ADD THIS
        source_pk: slot.source_pk,
        source_sk: slot.source_sk,

        date: slot.date,
        start: slot.start,
        end: slot.end,
        outlet_code: slot.outlet_code,
        outlet_name: slot.outlet_name,
      };
    })
    .filter((candidate) => candidate.slot_id && candidate.worker_id);
}

export function buildNotifyCandidatesBySlotIds(
  input: BuildNotifyCandidatesBySlotIdsInput
): NotifyCandidate[] {
  const { slotIds, allSlots, worker, phoneOverride } = input;
  const slots = pickSlotsByIds(slotIds, allSlots);

  return buildNotifyCandidates({
    slots,
    worker,
    phoneOverride,
  });
}

export function buildNotifyCandidatesFromIntent(
  input: BuildNotifyCandidatesFromIntentInput
): NotifyCandidate[] {
  const { intent, allSlots, worker } = input;

  return buildNotifyCandidatesBySlotIds({
    slotIds: intent.slot_ids,
    allSlots,
    worker,
    phoneOverride: intent.options?.phone_override,
  });
}

export function extractSlotIdsFromCandidates(
  candidates: NotifyCandidate[]
): string[] {
  return candidates
    .map((candidate) => candidate.slot_id)
    .filter((slotId): slotId is string => Boolean(slotId));
}

export function groupCandidatesByWorker(
  input: GroupCandidatesByWorkerInput
): BatchNotifyGroup[] {
  const map = new Map<string, BatchNotifyGroup>();

  for (const candidate of input.candidates) {
    const workerId = (candidate.worker_id || "").trim();
    if (!workerId) continue;

    const existing = map.get(workerId);

    if (existing) {
      existing.candidates.push(candidate);
      existing.slot_ids.push(candidate.slot_id);
      if (!existing.phone && candidate.phone) {
        existing.phone = candidate.phone;
      }
      continue;
    }

    map.set(workerId, {
      worker_id: workerId,
      worker_name: candidate.worker_name,
      phone: candidate.phone,
      slot_ids: [candidate.slot_id],
      candidates: [candidate],
    });
  }

  return Array.from(map.values());
}

export function buildLegacyRespondRequests(
  input: BuildLegacyRespondRequestsInput
): LegacyRespondRequestItem[] {
  const normalizedSlotIds = Array.from(
    new Set(input.slotIds.map((id) => id.trim()).filter(Boolean))
  );

  if (!normalizedSlotIds.length) {
    return [];
  }

  const slotsById = indexSlotsById(input.allSlots);

  const items: Array<LegacyRespondRequestItem | null> = normalizedSlotIds.map(
    (slotId) => {
      const slot = slotsById.get(slotId);
      if (!slot) return null;

      const record = toRecord(slot);

      const sourcePk =
        normalizeText(record["source_pk"]) ||
        normalizeText(record["sourcePk"]) ||
        normalizeText(record["pk"]);

      const sourceSk =
        normalizeText(record["source_sk"]) ||
        normalizeText(record["sourceSk"]) ||
        normalizeText(record["sk"]);

      if (!sourcePk || !sourceSk) {
        return null;
      }

      const request: LegacyRespondRequestItem = {
        slotId,
        tenant_id: input.tenantId.trim(),
        source_pk: sourcePk,
        source_sk: sourceSk,
        dispatch_status: input.action,
      };

      return request;
    }
  );

  return items.filter(
    (item): item is LegacyRespondRequestItem => item !== null
  );
}

export function hasSendablePhone(candidate: NotifyCandidate): boolean {
  return Boolean(
    normalizePhone(candidate.phone) || normalizePhone(candidate.phone_override)
  );
}

export function splitCandidatesByPhone(candidates: NotifyCandidate[]): {
  sendable: NotifyCandidate[];
  missingPhone: NotifyCandidate[];
} {
  const sendable: NotifyCandidate[] = [];
  const missingPhone: NotifyCandidate[] = [];

  for (const candidate of candidates) {
    if (hasSendablePhone(candidate)) {
      sendable.push(candidate);
    } else {
      missingPhone.push(candidate);
    }
  }

  return {
    sendable,
    missingPhone,
  };
}

/* ==========================================================================
   CONTRACT RULE
   --------------------------------------------------------------------------
   Frontend must NOT override backend-provided dispatch contract.

   Priority:
   1. item.display_state from backend
   2. minimal fallback from raw_dispatch_status only
   3. never infer terminal accepted/rejected from stale historical fields
   ========================================================================== */
function normalizeDispatchDisplayState(item: {
  display_state?: FrontendDispatchDisplayState;
  raw_dispatch_status?: string;
}): FrontendDispatchDisplayState {
  // ✅ PRIORITY 1: TRUST BACKEND
  if (item.display_state) {
    return item.display_state;
  }

  // ✅ PRIORITY 2: MINIMAL SAFE FALLBACK
  const rawDispatchStatus = normalizeText(item.raw_dispatch_status).toLowerCase();

  switch (rawDispatchStatus) {
    case "not_sent":
      return "sendable";

    case "pending":
      return "pending";

    case "accepted":
      return "accepted";

    default:
      return "unknown";
  }
}

function buildBlockedReasonForDisplayState(args: {
  displayState: FrontendDispatchDisplayState;
  blockedReason?: string;
  rawSkipReason?: string;
}): string | undefined {
  // ✅ PRIORITY: backend first
  if (args.blockedReason) {
    return args.blockedReason;
  }

  if (args.rawSkipReason) {
    return args.rawSkipReason;
  }

  // ❌ DO NOT derive business meaning from display_state anymore
  return undefined;
}

/* ==========================================================================
   CONTRACT RULE
   --------------------------------------------------------------------------
   allowed_actions must come from backend.
   Frontend fallback is empty array only.
   ========================================================================== */
function buildAllowedActionsForDisplayState(
  explicitActions?: FrontendDispatchAction[]
): FrontendDispatchAction[] {
  if (Array.isArray(explicitActions) && explicitActions.length > 0) {
    return explicitActions;
  }

  return [];
}

export function buildSlotDispatchView(item: {
  slot_id: string;
  display_state?: FrontendDispatchDisplayState;
  allowed_actions?: FrontendDispatchAction[];
  blocked_reason?: string;
  raw_dispatch_status?: string;
  raw_worker_response?: string;
  raw_response_status?: string;
  raw_skip_reason?: string;
}): FrontendSlotDispatchView {
  const displayState = normalizeDispatchDisplayState({
    display_state: item.display_state,
    raw_dispatch_status: item.raw_dispatch_status,
  });

  const allowedActions = buildAllowedActionsForDisplayState(
    item.allowed_actions
  );

  return {
    slot_id: item.slot_id,
    display_state: displayState,
    blocked_reason: buildBlockedReasonForDisplayState({
      displayState,
      blockedReason: item.blocked_reason,
      rawSkipReason: item.raw_skip_reason,
    }),
    allowed_actions: allowedActions,
  };
}
/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/workspace/dispatch/dispatchMappers.ts

   PURPOSE
   ----------------------------------------------------------------------
   Pure mapping helpers for scheduler dispatch flows.

   These helpers:
   - build notify candidates from workspace slot data
   - keep mapping logic out of SchedulerWorkspaceView
   - do not perform fetch / persistence / UI orchestration

   CHANGELOG
   ----------------------------------------------------------------------
   - Added notify candidate builders
   - Added batch grouping helpers
   - Added slot selection helpers
   ====================================================================== */

import type {
  BatchNotifyGroup,
  BuildNotifyCandidatesBySlotIdsInput,
  BuildNotifyCandidatesInput,
  GroupCandidatesByWorkerInput,
  NotifyCandidate,
  SlotLite,
} from "./dispatchTypes";

function normalizePhone(phone?: string | null): string | undefined {
  const value = (phone || "").trim();
  return value ? value : undefined;
}

function indexSlotsById(slots: SlotLite[]): Map<string, SlotLite> {
  return new Map(slots.map((slot) => [slot.id, slot]));
}

export function pickSlotsByIds(slotIds: string[], allSlots: SlotLite[]): SlotLite[] {
  const byId = indexSlotsById(allSlots);

  return slotIds
    .map((id) => byId.get(id))
    .filter((slot): slot is SlotLite => Boolean(slot));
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
      const slotWorkerName =
        workerName || slot.worker_name || undefined;

      return {
        slot_id: slot.id,
        worker_id: slotWorkerId,
        worker_name: slotWorkerName,
        phone: overridePhone || workerPhone || slotPhone,
        phone_override: overridePhone,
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

export function hasSendablePhone(candidate: NotifyCandidate): boolean {
  return Boolean(normalizePhone(candidate.phone) || normalizePhone(candidate.phone_override));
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
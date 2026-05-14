/* ======================================================================
   src/components/scheduler/workspace/api/quickAdd.ts

   PURPOSE
   ----------------------------------------------------------------------
   Scheduler quick-add backend service helpers.

   DESIGN
   ----------------------------------------------------------------------
   - validate request payload
   - normalize quick-add input
   - generate next sequence
   - build assignment item
   - build pattern update keys
   - no route handler here
   ====================================================================== */

import type { QuickAddAssignmentItem, QuickAddInput } from "../utils/quickAddBuilder";
import {
  buildQuickAddAssignmentItem,
  buildQuickAddKeys,
  buildQuickAddPatternKey,
  normalizeQuickAdd,
} from "../utils/quickAddBuilder";

export type QuickAddRequest = QuickAddInput;

export type ExistingAssignmentLike = {
  slot_id?: string;
  date?: string;
  shift?: string;
  outlet_id?: string;
  worker_id?: string;
};

export type QuickAddPreparedResult = {
  assignmentItem: QuickAddAssignmentItem;
  patternKey: {
    pk: string;
    sk: string;
  };
  normalized: ReturnType<typeof normalizeQuickAdd>;
  seq: number;
};

function requireIsoDate(value: string, label: string): string {
  const next = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(next)) {
    throw new Error(`${label} must be YYYY-MM-DD`);
  }
  return next;
}

function requireTime(value: string | undefined, label: string): string {
  const next = (value ?? "").trim();
  if (!/^\d{1,2}:\d{2}$/.test(next)) {
    throw new Error(`${label} must be HH:MM`);
  }
  return next;
}

function requireText(value: string | undefined, label: string): string {
  const next = (value ?? "").trim();
  if (!next) {
    throw new Error(`${label} is required`);
  }
  return next;
}

function validateQuickAddRequest(input: QuickAddRequest): QuickAddRequest {
  const tenantId = requireText(input.tenantId, "tenantId");
  const date = requireIsoDate(input.date, "date");
  const workerId = requireText(input.workerId, "workerId");
  const workerName = requireText(input.workerName, "workerName");
  const workerLabel = requireText(input.workerLabel, "workerLabel");
  const workerPhone = (input.workerPhone ?? "").trim();
  const remarks = (input.remarks ?? "").trim();

  if (
    input.mode !== "shift" &&
    input.mode !== "off" &&
    input.mode !== "discipline_issue"
  ) {
    throw new Error("mode must be shift, off, or discipline_issue");
  }

  if (input.mode === "shift") {
    return {
      tenantId,
      date,
      workerId,
      workerName,
      workerLabel,
      workerPhone,
      remarks,
      mode: "shift",
      outletId: requireText(input.outletId, "outletId"),
      outletName: requireText(input.outletName, "outletName"),
      start: requireTime(input.start, "start"),
      end: requireTime(input.end, "end"),
    };
  }

const category = (input.category ?? "OFF").trim();

return {
  tenantId,
  date,
  workerId,
  workerName,
  workerLabel,
  workerPhone,
  remarks,

  mode:
    category === "DISCIPLINE_ISSUE"
      ? "discipline_issue"
      : category === "STANDBY"
        ? "shift"
        : "off",

  category,

  outletId:
    category === "SCHOOL"
      ? "SCHOOL"
      : category === "OFF"
        ? "OFF"
        : category === "DISCIPLINE_ISSUE"
          ? "DISCIPLINE_ISSUE"
          : category === "STANDBY"
            ? "IHM_STANDBY"
            : "OFF",

  outletName:
    category === "SCHOOL"
      ? "SCHOOL"
      : category === "OFF"
        ? "OFF"
        : category === "DISCIPLINE_ISSUE"
          ? "DISCIPLINE ISSUE"
          : category === "STANDBY"
            ? "IHM - STANDBY"
            : "OFF",

  start: requireTime(input.start, "start"),
  end: requireTime(input.end, "end"),
};
}

function extractSeqFromSlotId(slotId: string): number {
  const match = slotId.match(/__(\d+)$/);
  if (!match) return 0;

  const seq = Number(match[1]);
  return Number.isFinite(seq) ? seq : 0;
}

function isSameSequenceFamily(args: {
  existing: ExistingAssignmentLike;
  request: QuickAddRequest;
  normalized: ReturnType<typeof normalizeQuickAdd>;
}): boolean {
  const { existing, request, normalized } = args;

  const existingDate = (existing.date ?? "").trim();
  const existingShift = (existing.shift ?? "").trim();
  const existingOutletId = (existing.outlet_id ?? "").trim();
  const existingWorkerId = (existing.worker_id ?? "").trim();

  if (existingDate !== request.date) return false;
  if (existingWorkerId && existingWorkerId !== request.workerId) return false;

  if (
    normalized.shift === "OFF" ||
    normalized.shift === "SCHOOL" ||
    normalized.shift === "DISCIPLINE_ISSUE"
  ) {
    return (
      existingShift === normalized.shift &&
      existingOutletId === normalized.outletId
    );
  }

  return (
    existingShift === normalized.shift &&
    existingOutletId === normalized.outletId
  );
}

export function getNextQuickAddSeq(args: {
  existingItems: ExistingAssignmentLike[];
  request: QuickAddRequest;
}): number {
  const request = validateQuickAddRequest(args.request);
  const normalized = normalizeQuickAdd(request);

  let maxSeq = 0;

  for (const item of args.existingItems) {
    if (
      !isSameSequenceFamily({
        existing: item,
        request,
        normalized,
      })
    ) {
      continue;
    }

    const slotId = (item.slot_id ?? "").trim();
    const seq = extractSeqFromSlotId(slotId);

    if (seq > maxSeq) {
      maxSeq = seq;
    }
  }

  return maxSeq + 1;
}

export function prepareQuickAdd(args: {
  request: QuickAddRequest;
  existingItems: ExistingAssignmentLike[];
  nowIso?: string;
}): QuickAddPreparedResult {
  const request = validateQuickAddRequest(args.request);
  const normalized = normalizeQuickAdd(request);
  const seq = getNextQuickAddSeq({
    existingItems: args.existingItems,
    request,
  });

  const nowIso = (args.nowIso ?? new Date().toISOString()).trim();

  const keys = buildQuickAddKeys({
    tenantId: request.tenantId,
    date: request.date,
    workerId: request.workerId,
    normalized,
    seq,
  });

  const assignmentItem = buildQuickAddAssignmentItem({
    input: request,
    normalized,
    keys,
    nowIso,
  });

  const patternKey = buildQuickAddPatternKey({
    tenantId: request.tenantId,
    workerId: request.workerId,
    normalized,
  });

  return {
    assignmentItem,
    patternKey,
    normalized,
    seq,
  };
}
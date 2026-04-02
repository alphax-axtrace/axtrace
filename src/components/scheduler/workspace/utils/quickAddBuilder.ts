/* ======================================================================
   src/components/scheduler/workspace/utils/quickAddBuilder.ts

   PURPOSE
   ----------------------------------------------------------------------
   Build normalized scheduler quick-add records and keys.

   DESIGN
   ----------------------------------------------------------------------
   - pure helpers only
   - no DB calls here
   - no route logic here
   - strict TypeScript safe
   ====================================================================== */

export type QuickAddMode = "shift" | "off";

export type QuickAddInput = {
  tenantId: string;
  date: string;

  workerId: string;
  workerName: string;
  workerLabel: string;
  workerPhone?: string | null;

  mode: QuickAddMode;

  outletId?: string;
  outletName?: string;

  start?: string;
  end?: string;

  remarks?: string;
};

export type NormalizedQuickAdd = {
  outletId: string;
  outletName: string;
  restaurantId: string;
  restaurantName: string;
  shift: string;
  start: string;
  end: string;
  status: "assigned" | "off";
};

export type QuickAddKeys = {
  pk: string;
  sk: string;
  slotId: string;
  assignmentSkLegacy: string;
  assignmentSkV2: string;
};

export type QuickAddAssignmentItem = {
  pk: string;
  sk: string;
  assignment_sk_legacy: string;
  assignment_sk_v2: string;
  created_at: string;
  date: string;
  end: string;
  entity_type: "ASSIGNMENT";
  outlet_id: string;
  outlet_name: string;
  published_at: string;
  required_skill: null;
  restaurant_id: string;
  restaurant_name: string;
  shift: string;
  slot_id: string;
  source: "QUICK_ADD";
  start: string;
  status: "assigned" | "off";
  tenant_id: string;
  updated_at: string;
  week_label: string;
  worker_id: string;
  worker_label: string;
  worker_name: string;
  worker_phone: string;
  remarks?: string;
};

function requireNonEmpty(value: string | undefined | null, label: string): string {
  const next = (value ?? "").trim();
  if (!next) {
    throw new Error(`${label} is required`);
  }
  return next;
}

function padTime(value: string): string {
  return value.replace(":", "");
}

function buildWeekLabel(date: string): string {
  return `Schedule ${date}`;
}

function normalizeShift(input: QuickAddInput): NormalizedQuickAdd {
  const outletId = requireNonEmpty(input.outletId, "outletId");
  const outletName = requireNonEmpty(input.outletName, "outletName");
  const start = requireNonEmpty(input.start, "start");
  const end = requireNonEmpty(input.end, "end");

  return {
    outletId,
    outletName,
    restaurantId: outletId,
    restaurantName: outletName,
    shift: `${start}-${end}`,
    start,
    end,
    status: "assigned",
  };
}

function normalizeOff(input: QuickAddInput): NormalizedQuickAdd {
  const start = requireNonEmpty(input.start, "start");
  const end = requireNonEmpty(input.end, "end");

  return {
    outletId: "OFF",
    outletName: "OFF",
    restaurantId: "OFF",
    restaurantName: "OFF",
    shift: "OFF",
    start,
    end,
    status: "off",
  };
}

export function normalizeQuickAdd(input: QuickAddInput): NormalizedQuickAdd {
  if (input.mode === "off") {
    return normalizeOff(input);
  }

  return normalizeShift(input);
}

export function buildQuickAddSlotId(args: {
  normalized: NormalizedQuickAdd;
  date: string;
  seq: number;
}): string {
  const { normalized, date, seq } = args;

  if (normalized.shift === "OFF") {
    return `OFF__${date}__OFF__${seq}`;
  }

  return `${normalized.outletId}__${date}__${padTime(normalized.start)}_${padTime(
    normalized.end
  )}__${seq}`;
}

export function buildQuickAddKeys(args: {
  tenantId: string;
  date: string;
  workerId: string;
  normalized: NormalizedQuickAdd;
  seq: number;
}): QuickAddKeys {
  const { tenantId, date, workerId, normalized, seq } = args;

  const pk = `TENANT#${tenantId}#DATE#${date}`;
  const slotId = buildQuickAddSlotId({
    normalized,
    date,
    seq,
  });

  const sk = `RESTAURANT#${normalized.restaurantId}#SHIFT#${normalized.shift}#WORKER#${workerId}#SLOT#${slotId}`;

  const assignmentSkLegacy =
    normalized.shift === "OFF"
      ? `ASSIGNMENT#${date}#OFF#OFF#OFF#OFF`
      : `ASSIGNMENT#${date}#${normalized.outletId}#${normalized.shift}#${normalized.start}#${normalized.end}`;

  const assignmentSkV2 =
    normalized.shift === "OFF"
      ? `ASSIGNMENT#${date}#OFF#OFF#OFF#OFF#${slotId}`
      : `ASSIGNMENT#${date}#${normalized.outletId}#${normalized.shift}#${normalized.start}#${normalized.end}#${slotId}`;

  return {
    pk,
    sk,
    slotId,
    assignmentSkLegacy,
    assignmentSkV2,
  };
}

export function buildQuickAddAssignmentItem(args: {
  input: QuickAddInput;
  normalized: NormalizedQuickAdd;
  keys: QuickAddKeys;
  nowIso: string;
}): QuickAddAssignmentItem {
  const { input, normalized, keys, nowIso } = args;

  return {
    pk: keys.pk,
    sk: keys.sk,
    assignment_sk_legacy: keys.assignmentSkLegacy,
    assignment_sk_v2: keys.assignmentSkV2,
    created_at: nowIso,
    date: input.date,
    end: normalized.end,
    entity_type: "ASSIGNMENT",
    outlet_id: normalized.outletId,
    outlet_name: normalized.outletName,
    published_at: nowIso,
    required_skill: null,
    restaurant_id: normalized.restaurantId,
    restaurant_name: normalized.restaurantName,
    shift: normalized.shift,
    slot_id: keys.slotId,
    source: "QUICK_ADD",
    start: normalized.start,
    status: normalized.status,
    tenant_id: input.tenantId,
    updated_at: nowIso,
    week_label: buildWeekLabel(input.date),
    worker_id: input.workerId,
    worker_label: input.workerLabel,
    worker_name: input.workerName,
    worker_phone: (input.workerPhone ?? "").trim(),
    remarks: (input.remarks ?? "").trim(),
  };
}

export function buildQuickAddPatternKey(args: {
  tenantId: string;
  workerId: string;
  normalized: NormalizedQuickAdd;
}): { pk: string; sk: string } {
  const { tenantId, workerId, normalized } = args;

  const pk = `TENANT#${tenantId}#WORKER#${workerId}`;

  const sk =
    normalized.shift === "OFF"
      ? "PATTERN#TYPE#OFF"
      : `PATTERN#TYPE#SHIFT#OUTLET#${normalized.outletId}#SHIFT#${normalized.shift}`;

  return { pk, sk };
}
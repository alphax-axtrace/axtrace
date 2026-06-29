// src/components/scheduler/quickload/quickLoadTransform.ts
import type { QuickLoadAvailabilityOverlay } from "./availabilityTypes";
import { buildIsoDateRange } from "./quickLoadDateUtils";
import type {
  QuickLoadOutlet,
  QuickLoadOutletGroup,
  QuickLoadShift,
  QuickLoadState,
  QuickLoadWorker,
  QuickLoadWorkerMonthRow,
  QuickLoadWorkerWeekRow,
} from "./types";

type RawWorker = {
  id?: string;
  worker_id?: string;
  workerId?: string;

  worker_code?: string;
  workerCode?: string;

  name?: string;
  worker_name?: string;
  workerName?: string;
  worker_person_name?: string;

  worker_type?: string;
  workerType?: string;
  type?: string;
  employment_type?: string;
  employmentType?: string;

  assignment_mode?: string;
  assignmentMode?: string;

  permit_type?: string;
  permitType?: string;

  school?: string;
  employer?: string;
  address?: string;
  referral?: string;

  payment_type?: string;
  paymentType?: string;

  preferred_location?: string;
  preferredLocation?: string;
  preferred_locations?: string[];
  preferredLocations?: string[];

  skills?: string[];

  active?: boolean;

  worker_display_label?: string;
  workerDisplayLabel?: string;
  planning_label?: string;
  display_label?: string;

  preferred_language?: string;
  preferredLanguage?: string;
};

type RawOutlet = {
  id?: string;
  name?: string;
  zone?: string;

  service_start_date?: string;
  service_end_date?: string;
};

type RawSlot = Record<string, unknown> & {
  id?: string;
  sk?: string;
  pk?: string;
  source_sk?: string;
  source_pk?: string;

  slot_id?: string;
  original_slot_id?: string;

  date?: string;
  schedule_date?: string;
  work_date?: string;

  isDeleted?: boolean | string;
  delete_status?: string;
  record_status?: string;
  runtime_status?: string;

  outlet_id?: string;
  outlet_name?: string;
  location_id?: string;
  location_name?: string;

  shift?: string;
  start?: string;
  end?: string;
  duration_hours?: number;

  status?: string;
  dispatch_status?: string;
  response_status?: string;
  worker_response?: string;

  assigned_worker_id?: string;
  assigned_worker_label?: string;
  assigned_worker_name?: string;

  worker_id?: string;
  worker_label?: string;
  worker_name?: string;

  remarks?: string;
  remark?: string;
  remarks_text?: string;
  shift_remarks?: string;
  runtime_remarks?: string;
  note?: string;
  description?: string;
  discipline_reason?: string;

  pay_rate?: string;
  pay_rate_source?: string;
  confirmation_status?: string;
  updated_by?: string;
};

type RawSchedulerState = {
  workers?: RawWorker[];
  outlets?: RawOutlet[];
  slots?: RawSlot[];
};
function firstText(...values: unknown[]): string {
  for (const value of values) {
    const normalized = text(value);

    if (normalized) {
      return normalized;
    }
  }

  return "";
}
function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeEmploymentDisplay(value: string): string {
  const normalized = value.trim().toLowerCase();

  if (normalized === "full_time" || normalized === "full-time") return "FT";
  if (normalized === "part_time" || normalized === "part-time") return "PT";

  return value.trim();
}

function normalizeWorkerKey(value: string): string {
  return value
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/_+/g, "_");
}

function textList(values: unknown): string[] {
  if (!Array.isArray(values)) return [];

  return values.map((value) => text(value)).filter(Boolean);
}

function buildWorkerSearchText(worker: RawWorker): string {
  return [
    text(worker.worker_id),
    text(worker.workerId),
    text(worker.id),
    text(worker.worker_code),
    text(worker.workerCode),
    text(worker.worker_name),
    text(worker.workerName),
    text(worker.worker_person_name),
    text(worker.name),
    text(worker.worker_type),
    text(worker.workerType),
    text(worker.type),
    text(worker.employment_type),
    text(worker.employmentType),
    text(worker.assignment_mode),
    text(worker.assignmentMode),
    text(worker.permit_type),
    text(worker.permitType),
    text(worker.school),
    text(worker.employer),
    text(worker.address),
    text(worker.referral),
    text(worker.payment_type),
    text(worker.paymentType),
    text(worker.preferred_location),
    text(worker.preferredLocation),
    text(worker.planning_label),
    text(worker.worker_display_label),
    text(worker.workerDisplayLabel),
    text(worker.display_label),
    ...textList(worker.preferred_locations),
    ...textList(worker.preferredLocations),
    ...textList(worker.skills),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function isSoftDeleted(slot: RawSlot): boolean {
  const isDeleted = String(slot.is_deleted ?? slot.isDeleted ?? "")
    .trim()
    .toLowerCase();

  const deleteStatus = firstText(
    slot.delete_status,
    slot.record_status,
    slot.runtime_status,
  ).toUpperCase();

  return (
    slot.is_deleted === true ||
    slot.isDeleted === true ||
    isDeleted === "true" ||
    text(slot.deleted_at).length > 0 ||
    deleteStatus === "DELETED" ||
    deleteStatus === "REMOVED" ||
    deleteStatus === "CANCELLED" ||
    deleteStatus === "CANCELED"
  );
}

function getRawDate(slot: RawSlot): string {
  return text(slot.date) || text(slot.schedule_date) || text(slot.work_date);
}

function getRawWorkerId(slot: RawSlot): string {
  const assignedLabel = text(slot.assigned_worker_label);
  const workerLabel = text(slot.worker_label);

  const assignedLabelId = assignedLabel.split(/—/)[0]?.trim() || "";
  const workerLabelId = workerLabel.split(/—/)[0]?.trim() || "";

  return (
    text(slot.assigned_worker_id) ||
    text(slot.worker_id) ||
    assignedLabelId ||
    workerLabelId ||
    ""
  );
}

function getRawWorkerName(slot: RawSlot, workerId: string): string {
  const assignedLabel = text(slot.assigned_worker_label);
  const workerLabel = text(slot.worker_label);

  const assignedLabelName = assignedLabel.split(/—/)[1]?.trim() || "";
  const workerLabelName = workerLabel.split(/—/)[1]?.trim() || "";

  return (
    text(slot.assigned_worker_name) ||
    text(slot.worker_name) ||
    assignedLabelName ||
    workerLabelName ||
    workerId
  );
}

function getRawOutletId(slot: RawSlot): string {
  return (
    text(slot.outlet_id) ||
    text(slot.location_id) ||
    text(slot.outlet_name) ||
    text(slot.location_name) ||
    ""
  );
}

function getRawOutletName(slot: RawSlot, fallbackId: string): string {
  return (
    text(slot.outlet_name) ||
    text(slot.location_name) ||
    text(slot.outlet_id) ||
    text(slot.location_id) ||
    fallbackId
  );
}

function isRawOffSlot(slot: RawSlot): boolean {
  return (
    text(slot.status).toUpperCase() === "OFF" ||
    text(slot.shift).toUpperCase() === "OFF" ||
    text(slot.outlet_id).toUpperCase() === "OFF" ||
    text(slot.outlet_name).toUpperCase() === "OFF" ||
    text(slot.location_id).toUpperCase() === "OFF" ||
    text(slot.location_name).toUpperCase() === "OFF"
  );
}

function getOperationalRowId(slot: RawSlot, index: number): string {
  return (
    text(slot.id) ||
    text(slot.sk) ||
    text(slot.source_sk) ||
    [
      getRawDate(slot),
      getRawWorkerId(slot) || "UNKNOWN_WORKER",
      getRawOutletId(slot) || (isRawOffSlot(slot) ? "OFF" : "UNKNOWN_OUTLET"),
      text(slot.shift) || text(slot.status) || "UNKNOWN_SHIFT",
      text(slot.start),
      text(slot.end),
      String(index),
    ].join("__")
  );
}

function buildFallbackShiftId(slot: RawSlot, index: number): string {
  return [
    getRawDate(slot),
    normalizeWorkerKey(getRawWorkerId(slot) || "UNKNOWN_WORKER"),
    getRawOutletId(slot) || (isRawOffSlot(slot) ? "OFF" : "UNKNOWN_OUTLET"),
    text(slot.shift) || text(slot.status) || "UNKNOWN_SHIFT",
    text(slot.start),
    text(slot.end),
    String(index),
  ].join("__");
}

function addDaysIsoDate(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  if (![year, month, day].every(Number.isFinite)) return isoDate;

  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + days);

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function buildWeekDates(startDate: string): string[] {
  return Array.from({ length: 7 }, (_, index) =>
    addDaysIsoDate(startDate, index),
  );
}

function matchesSelectedIds(selectedIds: string[], id: string): boolean {
  return selectedIds.includes("all") || selectedIds.includes(id);
}

function buildOutletShortCode(name: string, fallbackId: string): string {
  const clean = name
    .replace(/^IFM\s*-\s*/i, "")
    .replace(/^IHM\s*-\s*/i, "")
    .replace(/^IS\s*-\s*/i, "")
    .replace(/^OCD\s*-\s*/i, "")
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .trim();

  const words = clean.split(/\s+/).filter(Boolean);
  const code = words
    .slice(0, 3)
    .map((word) => word[0]?.toUpperCase())
    .join("");

  return code || fallbackId.slice(0, 4).toUpperCase();
}

function parseOutletHierarchy(name: string): {
  company: string;
  brand: string;
} {
  const normalized = text(name);

  const parts = normalized
    .split(/\s+-\s+/)
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length >= 2) {
    return {
      company: parts[0].toUpperCase(),
      brand: parts[1].toUpperCase(),
    };
  }

  return {
    company: "OTHER",
    brand: normalized.toUpperCase() || "GENERAL",
  };
}

function calculateDurationHours(
  start: string,
  end: string,
  fallback: number,
): number {
  if (fallback > 0) return fallback;

  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);

  if (![sh, sm, eh, em].every(Number.isFinite)) return 0;

  const startMinutes = sh * 60 + sm;
  let endMinutes = eh * 60 + em;

  if (endMinutes <= startMinutes) endMinutes += 24 * 60;

  return Math.round(((endMinutes - startMinutes) / 60) * 100) / 100;
}

function normalizeOutlets(rawOutlets: RawOutlet[]): QuickLoadOutlet[] {
  return rawOutlets
    .map((outlet) => {
      const id = text(outlet.id);
      const name = text(outlet.name) || id;

      return {
        id,
        name,
        shortCode: buildOutletShortCode(name, id),
        zone: text(outlet.zone),

        service_start_date: text(outlet.service_start_date),
        service_end_date: text(outlet.service_end_date),
      };
    })
    .filter((outlet) => outlet.id);
}

function buildOutletGroups(outlets: QuickLoadOutlet[]): QuickLoadOutletGroup[] {
  const companyMap = new Map<string, Map<string, string[]>>();

  for (const outlet of outlets) {
    const { company, brand } = parseOutletHierarchy(outlet.name);

    const brandMap = companyMap.get(company) ?? new Map<string, string[]>();
    const outletIds = brandMap.get(brand) ?? [];

    brandMap.set(brand, [...outletIds, outlet.id]);
    companyMap.set(company, brandMap);
  }

  return Array.from(companyMap.entries())
    .map(([company, brandMap]) => ({
      company,
      brands: Array.from(brandMap.entries())
        .map(([brand, outletIds]) => ({
          brand,
          outletIds,
        }))
        .sort((a, b) => a.brand.localeCompare(b.brand)),
    }))
    .sort((a, b) => a.company.localeCompare(b.company));
}

function normalizeWorkers(rawWorkers: RawWorker[]): QuickLoadWorker[] {
  return rawWorkers
    .map((worker) => {
      const id = text(worker.worker_id) || text(worker.id);
      const name =
        text(worker.worker_name) ||
        text(worker.worker_person_name) ||
        text(worker.name) ||
        id;

      const label = name;

      const derivedDetails = deriveWorkerSearchDetails(worker);

      return {
        id,
        name,
        label,

        workerType:
          text(worker.worker_type) ||
          text(worker.type) ||
          text(worker.employment_type),

        preferredLanguage:
          text(worker.preferredLanguage) || text(worker.preferred_language),

        preferred_language:
          text(worker.preferred_language) || text(worker.preferredLanguage),

        active: worker.active !== false,

        workerCode: text(worker.worker_code) || text(worker.workerCode),
        employmentType: normalizeEmploymentDisplay(
          text(worker.employment_type) ||
          text(worker.employmentType) ||
          text(worker.worker_type) ||
          text(worker.workerType) ||
          text(worker.type) ||
          derivedDetails.employmentType,
        ),
        assignmentMode:
          text(worker.assignment_mode) || text(worker.assignmentMode),
        permitType:
          text(worker.permit_type) ||
          text(worker.permitType) ||
          derivedDetails.permitType,
        school: text(worker.school),
        employer: text(worker.employer) || derivedDetails.employer,
        address: text(worker.address),
        referral: text(worker.referral),
        paymentType: text(worker.payment_type) || text(worker.paymentType),
        preferredLocation:
          text(worker.preferred_location) || text(worker.preferredLocation),
        preferredLocations: [
          ...textList(worker.preferred_locations),
          ...textList(worker.preferredLocations),
        ],
        skills: textList(worker.skills),
        searchText: buildWorkerSearchText(worker),
      };
    })
    .filter((worker) => worker.id);
}

function deriveWorkerSearchDetails(worker: RawWorker): {
  employmentType: string;
  assignmentMode: string;
  permitType: string;
  employer: string;
} {
  const source = [
    text(worker.worker_id),
    text(worker.workerId),
    text(worker.id),
    text(worker.worker_name),
    text(worker.workerName),
    text(worker.name),
  ]
    .filter(Boolean)
    .join(" ")
    .toUpperCase();

  const employmentType =
    source.includes("_FT_") || source.startsWith("FT_")
      ? "FT"
      : source.includes("_PT_") || source.startsWith("PT_")
        ? "PT"
        : "";

  const assignmentMode =
    source.includes("FLOATER") || source.includes("FLOAT") ? "FLOATER" : "";

  const permitTypes = ["TWP", "WP", "LOC", "SP", "EP", "PR", "LTVP", "HSS"];
  const permitType =
    permitTypes.find((permit) =>
      new RegExp(`(^|[_\\s-])${permit}([_\\s-]|$)`).test(source),
    ) || "";
  const employer =
    source
      .split(/[_\s-]+/)
      .find((part) =>
        ["DA", "IFM", "IHM", "IS", "OCD", "LOKAL"].includes(part),
      ) || "";
  return {
    employmentType,
    assignmentMode,
    permitType,
    employer,
  };
}

function normalizeOutletLookupKey(value: unknown): string {
  return String(value ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .toUpperCase();
}

function buildOutletAliasMap(
  outlets: QuickLoadOutlet[],
): Map<string, QuickLoadOutlet> {
  const map = new Map<string, QuickLoadOutlet>();

  for (const outlet of outlets) {
    const idKey = normalizeOutletLookupKey(outlet.id);
    const nameKey = normalizeOutletLookupKey(outlet.name);

    if (idKey) map.set(idKey, outlet);
    if (nameKey) map.set(nameKey, outlet);
  }

  return map;
}

function getOperationalStatus(slot: RawSlot): string {
  return (
    text(slot.status) ||
    text(slot.response_status) ||
    text(slot.worker_response) ||
    text(slot.dispatch_status) ||
    "VISIBLE"
  ).toUpperCase();
}

function normalizeConfirmationStatus(
  value: unknown,
): "CONFIRMED" | "NOT_CONFIRMED" | undefined {
  if (value === "CONFIRMED") return "CONFIRMED";
  if (value === "NOT_CONFIRMED") return "NOT_CONFIRMED";
  return undefined;
}

function normalizeShifts(
  rawSlots: RawSlot[],
  outletByAlias: Map<string, QuickLoadOutlet>,
): QuickLoadShift[] {
  return rawSlots
    .filter((slot) => !isSoftDeleted(slot))
    .map((slot, index) => {
      const originalSlotId =
        text(slot.original_slot_id) ||
        text(slot.slot_id) ||
        text(slot.source_sk) ||
        text(slot.sk) ||
        text(slot.id);

      const rowId = getOperationalRowId(slot, index);
      const id = rowId || buildFallbackShiftId(slot, index);
      const date = getRawDate(slot);

      const rawOutletId = getRawOutletId(slot);
      const rawOutletName = getRawOutletName(slot, rawOutletId);
      const isOff = isRawOffSlot(slot);

      const outlet =
        outletByAlias.get(normalizeOutletLookupKey(rawOutletId)) ||
        outletByAlias.get(normalizeOutletLookupKey(rawOutletName));

      const outletId = isOff ? "OFF" : outlet?.id || rawOutletId;
      const outletName = isOff
        ? "OFF"
        : outlet?.name || rawOutletName || outletId;

      const workerId = getRawWorkerId(slot);
      const workerName = getRawWorkerName(slot, workerId);

      const start = text(slot.start);
      const end = text(slot.end);
      const status = getOperationalStatus(slot);
      const shiftLabel = text(slot.shift);
      const remarks = firstText(
        slot.remarks,
        slot.remark,
        slot.remarks_text,
        slot.shift_remarks,
        slot.runtime_remarks,
        slot.note,
        slot.description,
        slot.discipline_reason,
      );
      const payRateRaw = slot.pay_rate;
      const payRate =
        payRateRaw === undefined ||
          payRateRaw === null ||
          String(payRateRaw).trim() === ""
          ? undefined
          : Number(payRateRaw);

      const payRateSource =
        typeof slot.pay_rate_source === "string"
          ? slot.pay_rate_source.trim().toUpperCase()
          : "";

      return {
        id,
        original_slot_id: originalSlotId,

        pk: text(slot.pk),
        sk: text(slot.sk),
        source_pk: text(slot.source_pk),
        source_sk: text(slot.source_sk),

        confirmation_status: normalizeConfirmationStatus(
          slot.confirmation_status,
        ),
        updated_by: text(slot.updated_by),

        date,
        outletId,
        outletName,
        outletShortCode:
          outlet?.shortCode || buildOutletShortCode(outletName, outletId),
        workerId,
        workerName,
        shift: shiftLabel,
        start,
        end,
        durationHours: calculateDurationHours(
          start,
          end,
          slot.duration_hours ?? 0,
        ),
        status,
        remarks,

        payRate,
        payRateSource,

        isOff,
        isClosed: normalizeWorkerKey(workerId) === "RESTAURANT_CLOSED",
      };
    })
    .filter(
      (shift) =>
        shift.id &&
        shift.date &&
        shift.workerId &&
        (shift.outletId || shift.isOff),
    );
}

function buildWorkersWithShiftFallback(params: {
  workers: QuickLoadWorker[];
  shifts: QuickLoadShift[];
}): QuickLoadWorker[] {
  const { workers, shifts } = params;
  const workerMap = new Map<string, QuickLoadWorker>();

  for (const worker of workers) {
    workerMap.set(normalizeWorkerKey(worker.id), worker);
  }

  for (const shift of shifts) {
    const workerKey = normalizeWorkerKey(shift.workerId);
    if (!workerKey || workerMap.has(workerKey)) continue;

    workerMap.set(workerKey, {
      id: shift.workerId,
      name: shift.workerName || shift.workerId,
      label: shift.workerName || shift.workerId,
      workerType: "",
      active: true,
    });
  }

  return Array.from(workerMap.values());
}

function isAllOutletFilter(outletIds: string[]): boolean {
  return outletIds.length === 0 || outletIds.includes("all");
}

function isHiddenOperationalStatus(status: string): boolean {
  const normalizedStatus = status.toUpperCase();

  return (
    normalizedStatus === "DELETED" ||
    normalizedStatus === "REMOVED" ||
    normalizedStatus === "CANCELLED" ||
    normalizedStatus === "CANCELED"
  );
}

function isVisibleShift(shift: QuickLoadShift, outletIds: string[]): boolean {
  if (isHiddenOperationalStatus(shift.status)) {
    return false;
  }

  const isAllOutlet = isAllOutletFilter(outletIds);

  if (isAllOutlet) return true;

  const selectedKeys = outletIds.map(normalizeOutletLookupKey);

  if (shift.isOff) {
    return selectedKeys.includes("OFF") || selectedKeys.includes("__OFF__");
  }

  const shiftOutletId = normalizeOutletLookupKey(shift.outletId);
  const shiftOutletName = normalizeOutletLookupKey(shift.outletName);

  return (
    selectedKeys.includes(shiftOutletId) ||
    selectedKeys.includes(shiftOutletName)
  );
}

function compareQuickLoadShifts(a: QuickLoadShift, b: QuickLoadShift): number {
  if (a.isOff && !b.isOff) return 1;
  if (!a.isOff && b.isOff) return -1;

  const outletCompare = a.outletName.localeCompare(b.outletName);
  if (outletCompare !== 0) return outletCompare;

  const startCompare = a.start.localeCompare(b.start);
  if (startCompare !== 0) return startCompare;

  return a.id.localeCompare(b.id);
}

function summarizeShifts(days: Array<{ shifts: QuickLoadShift[] }>): {
  totalShifts: number;
  totalHours: number;
} {
  const totalShifts = days.reduce((sum, day) => sum + day.shifts.length, 0);

  const totalHours = days.reduce((sum, day) => {
    return (
      sum +
      day.shifts.reduce((daySum, shift) => daySum + shift.durationHours, 0)
    );
  }, 0);

  return {
    totalShifts,
    totalHours: Math.round(totalHours * 100) / 100,
  };
}

export function buildQuickLoadState(state: RawSchedulerState): QuickLoadState {
  const rawWorkers = Array.isArray(state.workers) ? state.workers : [];
  const rawOutlets = Array.isArray(state.outlets) ? state.outlets : [];
  const rawSlots = Array.isArray(state.slots) ? state.slots : [];

  const outlets = normalizeOutlets(rawOutlets);
  const baseWorkers = normalizeWorkers(rawWorkers);
  const outletGroups = buildOutletGroups(outlets);
  const outletByAlias = buildOutletAliasMap(outlets);
  const shifts = normalizeShifts(rawSlots, outletByAlias);
  const workers = buildWorkersWithShiftFallback({
    workers: baseWorkers,
    shifts,
  });

  return {
    workers,
    outlets,
    outletGroups,
    shifts,
  };
}
function buildShiftLookup(
  shifts: QuickLoadShift[],
  outletIds: string[],
): Map<string, QuickLoadShift[]> {
  const lookup = new Map<string, QuickLoadShift[]>();

  for (const shift of shifts) {
    if (!isVisibleShift(shift, outletIds)) {
      continue;
    }

    const workerKey = normalizeWorkerKey(shift.workerId);
    const key = `${workerKey}#${shift.date}`;

    const current = lookup.get(key);

    if (current) {
      current.push(shift);
      continue;
    }

    lookup.set(key, [shift]);
  }

  for (const shiftsForDay of lookup.values()) {
    shiftsForDay.sort(compareQuickLoadShifts);
  }

  return lookup;
}

export function buildWorkerWeekRows(params: {
  quickLoadState: QuickLoadState;
  startDate: string;
  workerIds?: string[];
  outletIds?: string[];
}): QuickLoadWorkerWeekRow[] {
  const {
    quickLoadState,
    startDate,
    workerIds = ["all"],
    outletIds = ["all"],
  } = params;

  const weekDates = buildWeekDates(startDate);

  const shiftLookup = buildShiftLookup(quickLoadState.shifts, outletIds);

  return quickLoadState.workers
    .filter((worker) => matchesSelectedIds(workerIds, worker.id))
    .map((worker) => {
      const workerKey = normalizeWorkerKey(worker.id);

      const days = weekDates.map((date) => {
        const matchedShifts = shiftLookup.get(`${workerKey}#${date}`) ?? [];

        return {
          date,
          availability: [] as QuickLoadAvailabilityOverlay[],
          shifts: matchedShifts,
        };
      });

      const summary = summarizeShifts(days);

      return {
        worker,
        days,
        totalShifts: summary.totalShifts,
        totalHours: summary.totalHours,
      };
    })
    .filter((row) => row.worker.active !== false);
}

export function buildWorkerMonthRows(params: {
  quickLoadState: QuickLoadState;
  year: number;
  month: number;
  workerIds?: string[];
  outletIds?: string[];
}): QuickLoadWorkerMonthRow[] {
  const {
    quickLoadState,
    year,
    month,
    workerIds = ["all"],
    outletIds = ["all"],
  } = params;

  const monthPrefix = `${year}-${String(month).padStart(2, "0")}`;
  const daysInMonth = new Date(year, month, 0).getDate();

  const shiftLookup = buildShiftLookup(quickLoadState.shifts, outletIds);

  return quickLoadState.workers
    .filter((worker) => matchesSelectedIds(workerIds, worker.id))
    .map((worker) => {
      const workerKey = normalizeWorkerKey(worker.id);

      const days = Array.from({ length: daysInMonth }, (_, index) => {
        const dayNumber = index + 1;
        const date = `${monthPrefix}-${String(dayNumber).padStart(2, "0")}`;

        return {
          date,
          availability: [] as QuickLoadAvailabilityOverlay[],
          shifts: shiftLookup.get(`${workerKey}#${date}`) ?? [],
        };
      });

      const summary = summarizeShifts(days);

      return {
        worker,
        days,
        totalShifts: summary.totalShifts,
        totalHours: summary.totalHours,
      };
    })
    .filter((row) => row.worker.active !== false);
}

export function buildWorkerDateRangeRows(params: {
  quickLoadState: QuickLoadState;
  startDate: string;
  endDate: string;
  workerIds?: string[];
  outletIds?: string[];
}): QuickLoadWorkerWeekRow[] {
  const {
    quickLoadState,
    startDate,
    endDate,
    workerIds = ["all"],
    outletIds = ["all"],
  } = params;

  const rangeDates = buildIsoDateRange({
    startDate,
    endDate,
    maxDays: 35,
  });

  const shiftLookup = buildShiftLookup(quickLoadState.shifts, outletIds);

  return quickLoadState.workers
    .filter((worker) => matchesSelectedIds(workerIds, worker.id))
    .map((worker) => {
      const workerKey = normalizeWorkerKey(worker.id);

      const days = rangeDates.map((date) => ({
        date,
        availability: [] as QuickLoadAvailabilityOverlay[],
        shifts: shiftLookup.get(`${workerKey}#${date}`) ?? [],
      }));

      const summary = summarizeShifts(days);

      return {
        worker,
        days,
        totalShifts: summary.totalShifts,
        totalHours: summary.totalHours,
      };
    })
    .filter((row) => row.worker.active !== false);
}

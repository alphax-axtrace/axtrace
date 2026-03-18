/* ======================================================================
   src/app/api/scheduler/run/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Scheduler Admin run endpoint.

   This route is used by SchedulerAdminPage to generate schedules.

   Tenant-aware MVP behavior:
   - demo tenant    → local demo scheduler output
   - infinix tenant → real master-data-driven scheduler output_json
                      from AX_SCHEDULER_MASTER_STAGING
   - other tenants  → real master-data-driven scheduler output_json
                      from AX_SCHEDULER_MASTER

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-09
   - ✅ ADD: /api/scheduler/run endpoint
   - ✅ ADD: local demo fallback mode for safe MVP iteration
   - ✅ ADD: backend proxy structure for real scheduler run API
   - ✅ ADD: backend payload.schedule → SchedulerDemoOutputJson mapper
   - ✅ FIX: explicit JobSlot typing to avoid TS assignment error on
            assigned_worker_id / assigned_worker_label
   - ✅ FIX: match backend restaurant_name to frontend outlet_name
            for MVP slot assignment mapping
   - ✅ KEEP: stable frontend response contract

   2026-03-10
   - ✅ UPDATE: run route is now tenant-aware
   - ✅ ADD: demo tenant path keeps existing runSchedulerDemo behavior
   - ✅ ADD: real tenant path builds workspace output_json from real master data
   - ✅ ADD: direct DynamoDB read from AX_SCHEDULER_MASTER for real tenant run
   - ✅ ADD: real master payload → SchedulerState/slots/insights/output_json mapping
   - ✅ REMOVE: real tenant dependency on demo clone output path

   2026-03-11
   - ✅ FIX: real tenant /run no longer auto-assigns during initialization
   - ✅ ADD: real tenant /run now returns raw weekly open shifts only
   - ✅ ADD: complete default SchedulerInsights object to satisfy strict types
   - ✅ KEEP: Auto Assign responsibility in workspace frontend action
   - ✅ ADD: merge persisted published ASSIGNMENT entities back into generated slots
   - ✅ FIX: refresh / rerun now preserves published worker assignment placement

   2026-03-11 (Weekly Generation)
   - ✅ FIX: scheduler run now treats schedule_date as anchor date, not single-day only
   - ✅ ADD: derive full Mon-Sun week range from schedule_date
   - ✅ FIX: SHIFT_REQUIREMENT filtering now includes the full selected week
   - ✅ FIX: persisted ASSIGNMENT loading now includes the full selected week
   - ✅ KEEP: existing output_json contract and slot merge behavior unchanged

   2026-03-11 (Assignment Key Stability)
   - ✅ FIX: merge now supports both legacy ASSIGNMENT key and slot-id-aware key
   - ✅ FIX: prevents same-signature sibling slots from collapsing into one persisted key
   - ✅ FIX: real tenant run no longer defaults into mock mode unless explicitly enabled

   2026-03-11 (Schedules Table Migration)
   - ✅ FIX: published assignments are now loaded from AX_SCHEDULES instead of AX_SCHEDULER_MASTER
   - ✅ KEEP: AX_SCHEDULER_MASTER is now used for master data only
   - ✅ KEEP: existing output_json response contract unchanged

   2026-03-11 (Assignment Merge Hardening)
   - ✅ FIX: published assignment merge now matches by slot_id only
   - ✅ REMOVE: legacy signature fallback during run merge to prevent duplicate restored slots
   - ✅ FIX: publish + rerun no longer duplicates same worker/day/time cards on weekly board

   2026-03-16
   - ✅ UPDATE: keep demo tenant on local demo flow
   - ✅ ADD: infinix tenant reads master data from AX_SCHEDULER_MASTER_STAGING
   - ✅ KEEP: other real tenants default to AX_SCHEDULER_MASTER
   - ✅ ADD: LOCATION entity support in normalizeMasterItems
   - ✅ ADD: DynamoDB typed-attribute support for S / N / BOOL / L parsing
   - ✅ FIX: real tenant master-data query now uses uppercase TENANT#<ID> pk
   - ✅ ADD: richer debug logs for worker/location sample inspection
   - ✅ ADD: FT / Full Time fallback availability generation when no AVAILABILITY rows exist in master data
   - ✅ ADD: default shift requirement fallback generation when no SHIFT_REQUIREMENT rows exist
   - ✅ ADD: fallback creates 3 standard daily shifts per outlet across selected week
   - ✅ FIX: fallback shift requirement headcount updated from 1 to 2 workers per shift
   - ✅ ADD: duplicate SHIFT_REQUIREMENT rows are now merged by outlet + date + shift + skill
   - ✅ FIX: real tenant /run now restores FT fallback availability before hydration

   2026-03-18
   - ✅ ADD: optional AUTO mode using assignSchedulerV1 deterministic engine
   - ✅ ADD: query param `mode=auto` to trigger backend auto assignment
   - ✅ KEEP: default INIT mode returns open shifts only (no assignment)
   - ✅ ADD: transform layer mapping master data → assignSchedulerV1 input
   - ✅ ADD: AUTO mode returns fully assigned slots + computed insights
   - ✅ KEEP: existing output_json contract unchanged for frontend
   - ✅ KEEP: assignment merge + DynamoDB hydration unchanged

   2026-03-18
   - ✅ FIX: import assignSchedulerV1 from correct scheduler engine path
   - ✅ FIX: rename useMockMode helper to shouldUseMockMode to avoid react-hooks lint false positive
   - ✅ KEEP: route behavior unchanged except explicit auto mode support
   ====================================================================== */

import { NextResponse } from "next/server";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  QueryCommand,
} from "@aws-sdk/lib-dynamodb";
import {
  runSchedulerDemo,
  type SchedulerDemoOutputJson,
} from "@/components/scheduler/demo/runSchedulerDemo";
import {
  hydrateSchedulerWeekFromMasterData,
  deriveDayOfWeekFromDate,
  type SchedulerMasterPayload,
  type SchedulerMasterRestaurant,
  type SchedulerMasterWorker,
  type SchedulerMasterAvailability,
  type SchedulerMasterShiftRequirement,
} from "@/components/scheduler/demo/hydrdateSchedulerWeek";
import { generateJobSlots } from "@/components/scheduler/engine/generateJobSlots";
import { assignSchedulerV1 } from "../../../../components/scheduler/engine/assignSchedulerV1";
import type {
  ContractRequirement,
  JobSlot,
  Skill,
  SchedulerInsights,
  outlets,
  Worker,
  SchedulerPolicy,
  OutletId,
  DayOfWeek,
} from "@/components/scheduler/types";
type SchedulerRunRequest = {
  tenant_id?: string;
  schedule_date?: string;
};

type SchedulerRunApiResponse = {
  ok: boolean;
  source?: string;
  tenant_id?: string;
  schedule_date?: string;
  output_json?: SchedulerDemoOutputJson;
  reason?: string;
};

type PersistedAssignmentItem = {
  pk?: string;
  sk?: string;
  entity_type?: string;
  week_label?: string;
  date?: string;
  slot_id?: string;
  outlet_id?: string;
  outlet_name?: string;
  restaurant_id?: string;
  restaurant_name?: string;
  shift?: string;
  start?: string;
  end?: string;
  worker_id?: string;
  worker_label?: string;
  worker_name?: string;
  status?: string;
};

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));

const SCHEDULES_TABLE =
  process.env.AX_SCHEDULES_TABLE || "AX_SCHEDULES";

function getMasterTableByTenant(tenantId: string): string {
  const normalizedTenantId = tenantId.trim().toLowerCase();

  if (normalizedTenantId === "infinix") {
    return "AX_SCHEDULER_MASTER_STAGING";
  }

  return process.env.AX_SCHEDULER_MASTER_TABLE || "AX_SCHEDULER_MASTER";
}

function shouldUseMockMode(): boolean {
  const v = (process.env.SCHEDULER_ADMIN_USE_LOCAL_DEMO || "false")
    .trim()
    .toLowerCase();

  return ["1", "true", "yes", "y", "on"].includes(v);
}

function asString(v: unknown): string {
  if (typeof v === "string") {
    return v.trim();
  }

  if (v && typeof v === "object" && "S" in v) {
    const value = (v as { S?: unknown }).S;
    return typeof value === "string" ? value.trim() : "";
  }

  return "";
}

function asBoolean(v: unknown): boolean {
  if (typeof v === "boolean") return v;

  if (v && typeof v === "object") {
    if ("BOOL" in v) {
      return Boolean((v as { BOOL?: unknown }).BOOL);
    }

    if ("S" in v) {
      const s = String((v as { S?: unknown }).S || "").trim().toLowerCase();
      return (
        s === "true" ||
        s === "1" ||
        s === "yes" ||
        s === "y" ||
        s === "active"
      );
    }
  }

  if (typeof v === "string") {
    const s = v.trim().toLowerCase();
    return (
      s === "true" ||
      s === "1" ||
      s === "yes" ||
      s === "y" ||
      s === "active"
    );
  }

  return false;
}

function asNumber(v: unknown): number {
  if (typeof v === "number" && Number.isFinite(v)) return v;

  if (v && typeof v === "object" && "N" in v) {
    const raw = (v as { N?: unknown }).N;
    const n = Number(raw);
    return Number.isFinite(n) ? n : 0;
  }

  if (typeof v === "string") {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  }

  return 0;
}

function asStringArray(v: unknown): string[] {
  if (Array.isArray(v)) {
    return v.map((x) => asString(x)).filter(Boolean);
  }

  if (v && typeof v === "object" && "L" in v) {
    const list = (v as { L?: unknown }).L;
    if (Array.isArray(list)) {
      return list.map((x) => asString(x)).filter(Boolean);
    }
  }

  if (typeof v === "string") {
    const s = v.trim();
    if (!s) return [];

    try {
      const parsed = JSON.parse(s) as unknown;
      if (Array.isArray(parsed)) {
        return parsed.map((x) => asString(x)).filter(Boolean);
      }
    } catch {
      // ignore
    }

    return s
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
  }

  return [];
}

function parseIsoDate(value: string): Date | null {
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return null;
  }

  const date = new Date(`${trimmed}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date;
}

function formatIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addDaysIso(value: string, days: number): string {
  const base = parseIsoDate(value);
  if (!base) return value;

  const next = new Date(base);
  next.setUTCDate(next.getUTCDate() + days);
  return formatIsoDate(next);
}

function getWeekStartMonday(anchorDate: string): string {
  const date = parseIsoDate(anchorDate);
  if (!date) return anchorDate;

  const day = date.getUTCDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;

  const monday = new Date(date);
  monday.setUTCDate(monday.getUTCDate() + diffToMonday);

  return formatIsoDate(monday);
}

function getWeekDatesFromAnchor(anchorDate: string): string[] {
  const monday = getWeekStartMonday(anchorDate);
  return Array.from({ length: 7 }, (_, index) => addDaysIso(monday, index));
}

function buildDefaultFTAvailability(
  workers: SchedulerMasterWorker[],
  scheduleDate: string
): SchedulerMasterAvailability[] {
  const weekDates = getWeekDatesFromAnchor(scheduleDate);
  const result: SchedulerMasterAvailability[] = [];

  for (const worker of workers) {
    const workerId = asString(worker.worker_id);
    const workerType = asString(worker.worker_type).toLowerCase();

    if (!workerId) continue;

    const isFT =
      workerType === "ft" ||
      workerType === "full_time" ||
      workerType === "full-time" ||
      workerType === "full time";

    if (!isFT) continue;

    for (const date of weekDates) {
      result.push({
        worker_id: workerId,
        date,
        available: true,
        preferred_shift: "",
      });
    }
  }

  return result;
}

function buildDefaultShiftRequirements(args: {
  restaurants: SchedulerMasterRestaurant[];
  scheduleDate: string;
}): SchedulerMasterShiftRequirement[] {
  const { restaurants, scheduleDate } = args;
  const weekDates = getWeekDatesFromAnchor(scheduleDate);

  const defaultShifts = [
    { shift: "10:00-14:00", required_workers: 2, required_skill: "" },
    { shift: "14:00-18:00", required_workers: 2, required_skill: "" },
    { shift: "18:00-22:00", required_workers: 2, required_skill: "" },
  ];

  const result: SchedulerMasterShiftRequirement[] = [];

  for (const restaurant of restaurants) {
    const restaurantId = asString(restaurant.restaurant_id);
    if (!restaurantId) continue;

    for (const date of weekDates) {
      for (const shiftDef of defaultShifts) {
        result.push({
          restaurant_id: restaurantId,
          date,
          shift: shiftDef.shift,
          required_workers: shiftDef.required_workers,
          required_skill: shiftDef.required_skill,
        });
      }
    }
  }

  return result;
}

function mergeShiftRequirements(
  requirements: SchedulerMasterShiftRequirement[]
): SchedulerMasterShiftRequirement[] {
  const mergedMap = new Map<string, SchedulerMasterShiftRequirement>();

  for (const item of requirements) {
    const restaurantId = asString(item.restaurant_id);
    const date = asString(item.date);
    const shift = asString(item.shift);
    const requiredSkill = asString(item.required_skill);
    const requiredWorkers = asNumber(item.required_workers);

    if (!restaurantId || !date || !shift) {
      continue;
    }

    const mergeKey = [
      restaurantId,
      date,
      shift,
      requiredSkill,
    ].join("|");

    const existing = mergedMap.get(mergeKey);

    if (!existing) {
      mergedMap.set(mergeKey, {
        restaurant_id: restaurantId,
        date,
        shift,
        required_workers: requiredWorkers,
        required_skill: requiredSkill,
      });
      continue;
    }

    existing.required_workers =
      asNumber(existing.required_workers) + requiredWorkers;
  }

  return Array.from(mergedMap.values());
}

async function loadAllTenantItems(
  tenantId: string
): Promise<Record<string, unknown>[]> {
  const pk = `TENANT#${tenantId.toUpperCase()}`;
  const tableName = getMasterTableByTenant(tenantId);
  const items: Record<string, unknown>[] = [];
  let lastEvaluatedKey: Record<string, unknown> | undefined = undefined;

  do {
    const resp = await ddb.send(
      new QueryCommand({
        TableName: tableName,
        KeyConditionExpression: "pk = :pk",
        ExpressionAttributeValues: {
          ":pk": pk,
        },
        ExclusiveStartKey: lastEvaluatedKey,
      })
    );

    const pageItems = Array.isArray(resp.Items)
      ? (resp.Items as Record<string, unknown>[])
      : [];

    items.push(...pageItems);
    lastEvaluatedKey = resp.LastEvaluatedKey as
      | Record<string, unknown>
      | undefined;
  } while (lastEvaluatedKey);

  return items;
}

async function loadPublishedAssignments(
  tenantId: string,
  scheduleDate: string
): Promise<PersistedAssignmentItem[]> {
  const weekDates = getWeekDatesFromAnchor(scheduleDate);

  const results = await Promise.all(
    weekDates.map(async (date) => {
      const pk = `TENANT#${tenantId}#DATE#${date}`;
      const prefix = "RESTAURANT#";
      const items: PersistedAssignmentItem[] = [];
      let lastEvaluatedKey: Record<string, unknown> | undefined = undefined;

      do {
        const resp = await ddb.send(
          new QueryCommand({
            TableName: SCHEDULES_TABLE,
            KeyConditionExpression: "pk = :pk AND begins_with(sk, :skPrefix)",
            ExpressionAttributeValues: {
              ":pk": pk,
              ":skPrefix": prefix,
            },
            ExclusiveStartKey: lastEvaluatedKey,
          })
        );

        const pageItems = Array.isArray(resp.Items)
          ? (resp.Items as PersistedAssignmentItem[])
          : [];

        items.push(...pageItems);
        lastEvaluatedKey = resp.LastEvaluatedKey as
          | Record<string, unknown>
          | undefined;
      } while (lastEvaluatedKey);

      return items;
    })
  );

  return results
    .flat()
    .filter((item) => asString(item.status).toLowerCase() === "assigned");
}

function normalizeMasterItems(
  items: Record<string, unknown>[]
): SchedulerMasterPayload {
  const restaurants: SchedulerMasterRestaurant[] = [];
  const workers: SchedulerMasterWorker[] = [];
  const availability: SchedulerMasterAvailability[] = [];
  const shift_requirements: SchedulerMasterShiftRequirement[] = [];

  for (const item of items) {
    const entityType = asString(item.entity_type);

    if (entityType === "RESTAURANT" || entityType === "LOCATION") {
      restaurants.push({
        restaurant_id:
          asString(item.restaurant_id) ||
          asString(item.location_id) ||
          asString(item.location_code) ||
          asString(item.id),

        name:
          asString(item.name) ||
          asString(item.location_label) ||
          asString(item.location_name_raw),

        location:
          asString(item.location) ||
          asString(item.zone) ||
          asString(item.address) ||
          asString(item.postal_district_label) ||
          asString(item.country_code),

        priority:
          asString(item.priority) ||
          asString(item.record_status),

        active:
          item.active === undefined ? true : asBoolean(item.active),
      });
      continue;
    }

    if (entityType === "WORKER") {
      const preferredLocations = asStringArray(item.preferred_locations);
      const singlePreferredLocation = asString(item.preferred_location);

      workers.push({
        worker_id:
          asString(item.worker_id) ||
          asString(item.user_id) ||
          asString(item.id),
        name:
          asString(item.worker_person_name) ||
          asString(item.name) ||
          asString(item.worker_name_cleaned) ||
          asString(item.worker_name_raw),
        worker_type:
          asString(item.worker_type) ||
          asString(item.employment_type) ||
          "part_time",
        skills: asStringArray(item.skills),
        preferred_locations:
          preferredLocations.length > 0
            ? preferredLocations
            : singlePreferredLocation
              ? [singlePreferredLocation]
              : [],
        phone: asString(item.phone),
        active:
          asBoolean(item.scheduler_eligible) ||
          asBoolean(item.active),
      });
      continue;
    }

    if (entityType === "AVAILABILITY") {
      availability.push({
        worker_id: asString(item.worker_id),
        date: asString(item.date),
        available: asBoolean(item.available),
        preferred_shift: asString(item.preferred_shift),
      });
      continue;
    }

    if (entityType === "SHIFT_REQUIREMENT") {
      shift_requirements.push({
        restaurant_id: asString(item.restaurant_id),
        date: asString(item.date),
        shift: asString(item.shift),
        required_workers: asNumber(item.required_workers),
        required_skill: asString(item.required_skill),
      });
    }
  }

  return {
    restaurants,
    workers,
    availability,
    shift_requirements,
  };
}

function splitShiftRange(shift: string): { start: string; end: string } {
  const trimmed = shift.trim();
  if (!trimmed) {
    return { start: "", end: "" };
  }

  const parts = trimmed.split("-");
  if (parts.length >= 2) {
    return {
      start: parts[0]?.trim() || "",
      end: parts[1]?.trim() || "",
    };
  }

  return {
    start: trimmed,
    end: "",
  };
}

function buildContractRequirements(
  master: SchedulerMasterPayload,
  scheduleDate: string
): Array<ContractRequirement & { date?: string }> {
  const requirements = Array.isArray(master.shift_requirements)
    ? master.shift_requirements
    : [];

  const weekDates = new Set(getWeekDatesFromAnchor(scheduleDate));

  return requirements
    .filter((item) => {
      const itemDate = asString(item.date);
      return !scheduleDate || weekDates.has(itemDate);
    })
    .map((item) => {
      const { start, end } = splitShiftRange(item.shift);
      const itemDate = asString(item.date);

      return {
        outlet_id: item.restaurant_id,
        dow: deriveDayOfWeekFromDate(itemDate),
        date: itemDate,
        shift: item.shift,
        start,
        end,
        required_headcount: item.required_workers,
        required_skills: item.required_skill
          ? ([item.required_skill] as Skill[])
          : [],
      };
    });
}

function buildOpenShiftSlots(rawSlots: JobSlot[]): JobSlot[] {
  return rawSlots.map((slot) => ({
    ...slot,
    status: "UNASSIGNED" as const,
    assigned_worker_id: undefined,
    assigned_worker_label: undefined,
    flags: Array.isArray(slot.flags) ? slot.flags : [],
  }));
}

function buildInitialAssignedHoursByWorker(
  workers: SchedulerMasterPayload["workers"]
): Record<string, number> {
  const result: Record<string, number> = {};

  for (const worker of workers) {
    const workerId = asString(worker.worker_id);
    if (workerId) {
      result[workerId] = 0;
    }
  }

  return result;
}

function buildInitialInsights(args: {
  weekLabel: string;
  workers: SchedulerMasterPayload["workers"];
  unassignedSlots: number;
}): SchedulerInsights {
  const { weekLabel, workers, unassignedSlots } = args;

  const ftCount = workers.filter((w) => {
    const type = asString(w.worker_type).toLowerCase();
    return (
      type === "ft" ||
      type === "full_time" ||
      type === "full-time" ||
      type === "full time"
    );
  }).length;

  const ptCount = workers.filter((w) => {
    const type = asString(w.worker_type).toLowerCase();
    return type === "pt" || type === "part_time" || type === "part-time";
  }).length;

  const totalWorkers = workers.length;

  return {
    week_label: weekLabel,
    ft_count: ftCount,
    pt_count: ptCount,
    submissions: {
      received: totalWorkers,
      total: totalWorkers,
    },
    rules_label:
      "Initial weekly open shifts generated. No auto-assignment applied yet.",
    confidence: 0,
    gaps: [],
    conflicts: [],
    fairness: {
      avg_pt_hours: 0,
      top: [],
      bottom: [],
    },
    recommendations: [
      {
        text: "Run Auto Assign to generate the first proposed schedule.",
        impact: `Current open shifts: ${unassignedSlots}`,
      },
    ],
  };
}

function mergeAssignmentsIntoSlots(args: {
  slots: JobSlot[];
  assignments: PersistedAssignmentItem[];
}): {
  slots: JobSlot[];
  assignedHoursByWorker: Record<string, number>;
} {
  const { slots, assignments } = args;

  const assignmentMapBySlotId = new Map<string, PersistedAssignmentItem>();

  for (const item of assignments) {
    const slotId = asString(item.slot_id);
    if (slotId) {
      assignmentMapBySlotId.set(slotId, item);
    }
  }

  const mergedSlots: JobSlot[] = slots.map((slot) => {
    const slotId = asString(slot.id);
    const matched = slotId ? assignmentMapBySlotId.get(slotId) : undefined;

    if (!matched) {
      return slot;
    }

    const workerId = asString(matched.worker_id);
    const workerLabel =
      asString(matched.worker_label) || asString(matched.worker_name);

    if (!workerId) {
      return slot;
    }

    return {
      ...slot,
      status: "ASSIGNED",
      assigned_worker_id: workerId,
      assigned_worker_label: workerLabel || workerId,
    };
  });

  const assignedHoursByWorker: Record<string, number> = {};
  for (const slot of mergedSlots) {
    if (slot.status !== "ASSIGNED" || !slot.assigned_worker_id) continue;

    const start = asString(slot.start);
    const end = asString(slot.end);

    const startParts = start.split(":");
    const endParts = end.split(":");

    if (startParts.length !== 2 || endParts.length !== 2) continue;

    const startMin = Number(startParts[0]) * 60 + Number(startParts[1]);
    const endMin = Number(endParts[0]) * 60 + Number(endParts[1]);

    if (
      !Number.isFinite(startMin) ||
      !Number.isFinite(endMin) ||
      endMin <= startMin
    ) {
      continue;
    }

    const hours = (endMin - startMin) / 60;
    assignedHoursByWorker[slot.assigned_worker_id] =
      (assignedHoursByWorker[slot.assigned_worker_id] ?? 0) + hours;
  }

  return {
    slots: mergedSlots,
    assignedHoursByWorker,
  };
}

function mapToAssignEngineInput(args: {
  master: SchedulerMasterPayload;
  slots: JobSlot[];
}) {
  const { master, slots } = args;

  const workerAvailabilityById = new Map<
    string,
    Array<{ dow: number; start: string; end: string }>
  >();

  for (const a of master.availability) {
    const workerId = asString(a.worker_id);
    const date = asString(a.date);

    if (!workerId || !date || !asBoolean(a.available)) continue;

    const dow = deriveDayOfWeekFromDate(date);
    const preferredShift = asString(a.preferred_shift);
    const { start, end } = splitShiftRange(preferredShift);

    const availabilityRow = {
      dow,
      start: start || "00:00",
      end: end || "23:59",
    };

    const existing = workerAvailabilityById.get(workerId) ?? [];
    existing.push(availabilityRow);
    workerAvailabilityById.set(workerId, existing);
  }

  const outlets = master.restaurants.map((r) => ({
    id: asString(r.restaurant_id),
    name: asString(r.name),
    zone: asString(r.location),
    halal_site: false,
  }));

  const workers = master.workers.map((w) => ({
    id: asString(w.worker_id),
    name: asString(w.name),
    type: asString(w.worker_type) || "part_time",
    home_zone: (w.preferred_locations?.[0] || "").toLowerCase(),
    availability: workerAvailabilityById.get(asString(w.worker_id)) ?? [],
    trained_outlets: [],
    banned_outlets: [],
    floating: true,
    primary_outlet_id: "",
    discipline_score: 0.8,
    max_weekly_hours: 44,
    visa_type: "None",
    halal_only: false,
    ft_off_days: [],
  }));

  return {
    outlets,
    workers,
    slots,
    policy: {
      fairness_weight: 0.4,
      distance_weight: 0.3,
      discipline_weight: 0.3,
      enforce_banned_outlet: true,
      enforce_trained_outlet: false,
      enforce_halal_rule: false,
      enforce_student_cap: true,
    },
  };
}

function buildRealOutputJson(args: {
  tenantId: string;
  scheduleDate: string;
  master: SchedulerMasterPayload;
  assignments: PersistedAssignmentItem[];
  mode: "init" | "auto";
}): SchedulerDemoOutputJson {
  const { scheduleDate, assignments, mode } = args;

  const weekStart = getWeekStartMonday(scheduleDate);

  const master: SchedulerMasterPayload = {
    restaurants: [...args.master.restaurants],
    workers: [...args.master.workers],
    availability: [...args.master.availability],
    shift_requirements: [...args.master.shift_requirements],
  };

  if (!master.availability || master.availability.length === 0) {
    console.log(
      "[scheduler/run] No availability found. Generating FT fallback availability."
    );

    master.availability = buildDefaultFTAvailability(
      master.workers,
      scheduleDate
    );

    console.log(
      "[scheduler/run] generated fallback availability =",
      master.availability.length
    );
  }

  if (!master.shift_requirements || master.shift_requirements.length === 0) {
    console.log(
      "[scheduler/run] No shift requirements found. Generating default requirements."
    );

    master.shift_requirements = buildDefaultShiftRequirements({
      restaurants: master.restaurants,
      scheduleDate,
    });

    console.log(
      "[scheduler/run] generated fallback shift requirements =",
      master.shift_requirements.length
    );
  }

  master.shift_requirements = mergeShiftRequirements(
    master.shift_requirements
  );

  console.log(
    "[scheduler/run] merged shift requirements =",
    master.shift_requirements.length
  );

  const hydrated = hydrateSchedulerWeekFromMasterData(master, weekStart);

  const requirements = buildContractRequirements(master, scheduleDate);

  const generatedSlots = generateJobSlots({
    weekStart,
    outlets: hydrated.outlets,
    requirements,
  });

  const openShiftSlots = buildOpenShiftSlots(generatedSlots);

  let finalSlots = openShiftSlots;
  let assignedHoursByWorker = buildInitialAssignedHoursByWorker(master.workers);
  let finalInsights: SchedulerInsights | undefined;

  if (mode === "auto") {
    console.log("[scheduler/run] AUTO mode → assignSchedulerV1");

    const mapped = mapToAssignEngineInput({
      master,
      slots: openShiftSlots,
    });

    const autoResult = assignSchedulerV1({
      weekLabel: hydrated.week.label,
      weekStart,
      outlets: mapped.outlets,
      workers: mapped.workers,
      slots: mapped.slots,
      policy: mapped.policy,
    });

    finalSlots = autoResult.slots;
    assignedHoursByWorker = autoResult.assignedHoursByWorker;
    finalInsights = autoResult.insights;
  } else {
    const merged = mergeAssignmentsIntoSlots({
      slots: openShiftSlots,
      assignments,
    });

    finalSlots = merged.slots;
    assignedHoursByWorker = {
      ...assignedHoursByWorker,
      ...merged.assignedHoursByWorker,
    };
  }

  const unassignedSlots = finalSlots.reduce(
    (acc, slot) => acc + (slot.status === "UNASSIGNED" ? 1 : 0),
    0
  );

  const initialInsights =
    finalInsights ??
    buildInitialInsights({
      weekLabel: hydrated.week.label,
      workers: master.workers,
      unassignedSlots,
    });

  return {
    kind: "scheduler_demo_v1",
    state: {
      ...hydrated,
      slots: finalSlots,
      insights: initialInsights,
      assignedHoursByWorker,
    },
    policy: hydrated.policy,
    insights: initialInsights,
    meta: {
      weekLabel: hydrated.week.label,
      confidencePct: Math.round((initialInsights.confidence ?? 0) * 100),
      unassignedSlots,
    },
  };
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as SchedulerRunRequest;
    const url = new URL(req.url);
    const mode = (url.searchParams.get("mode") || "init").toLowerCase();

    const tenantId =
      typeof body.tenant_id === "string" && body.tenant_id.trim()
        ? body.tenant_id.trim().toLowerCase()
        : "infinix";

    const scheduleDate =
      typeof body.schedule_date === "string" && body.schedule_date.trim()
        ? body.schedule_date.trim()
        : "";

    if (!scheduleDate) {
      return NextResponse.json(
        {
          ok: false,
          reason: "schedule_date is required",
        } satisfies SchedulerRunApiResponse,
        { status: 400 }
      );
    }

    if (mode !== "init" && mode !== "auto") {
      return NextResponse.json(
        {
          ok: false,
          reason: "mode must be init or auto",
        } satisfies SchedulerRunApiResponse,
        { status: 400 }
      );
    }

    // =========================================================
    // DEMO TENANT
    // =========================================================
    if (tenantId === "demo") {
      const demo = runSchedulerDemo("init");

      return NextResponse.json({
        ok: true,
        source: "demo",
        tenant_id: tenantId,
        schedule_date: scheduleDate,
        output_json: demo.outputs.output_json,
      } satisfies SchedulerRunApiResponse);
    }

    // Optional local override for non-demo tenant during explicit development
    if (shouldUseMockMode()) {
      const demo = runSchedulerDemo("init");

      return NextResponse.json({
        ok: true,
        source: "demo",
        tenant_id: tenantId,
        schedule_date: scheduleDate,
        output_json: demo.outputs.output_json,
      } satisfies SchedulerRunApiResponse);
    }

    // =========================================================
    // REAL TENANT
    // =========================================================
    const masterTable = getMasterTableByTenant(tenantId);

    console.log("[scheduler/run] tenantId =", tenantId);
    console.log("[scheduler/run] mode =", mode);
    console.log("[scheduler/run] MASTER_TABLE =", masterTable);
    console.log("[scheduler/run] SCHEDULES_TABLE =", SCHEDULES_TABLE);

    const [items, assignments] = await Promise.all([
      loadAllTenantItems(tenantId),
      loadPublishedAssignments(tenantId, scheduleDate),
    ]);

    console.log("[scheduler/run] item count =", items.length);

    const firstWorker = items.find((x) => asString(x.entity_type) === "WORKER");
    const firstLocation = items.find((x) => asString(x.entity_type) === "LOCATION");

    console.log("[scheduler/run] first WORKER =", firstWorker);
    console.log("[scheduler/run] first LOCATION =", firstLocation);

    console.log(
      "[scheduler/run] entity types =",
      Array.from(
        new Set(items.map((x) => asString(x.entity_type)).filter(Boolean))
      ).sort()
    );

    const master = normalizeMasterItems(items);

    console.log("[scheduler/run] restaurants =", master.restaurants.length);
    console.log("[scheduler/run] workers =", master.workers.length);
    console.log("[scheduler/run] availability =", master.availability.length);
    console.log(
      "[scheduler/run] shift_requirements =",
      master.shift_requirements.length
    );

    const outputJson = buildRealOutputJson({
      tenantId,
      scheduleDate,
      master,
      assignments,
      mode: mode as "init" | "auto",
    });

    return NextResponse.json({
      ok: true,
      source: mode === "auto" ? "real_master_auto_run" : "real_master_run",
      tenant_id: tenantId,
      schedule_date: scheduleDate,
      output_json: outputJson,
    } satisfies SchedulerRunApiResponse);
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Scheduler run failed";

    return NextResponse.json(
      {
        ok: false,
        reason: message,
      } satisfies SchedulerRunApiResponse,
      { status: 500 }
    );
  }
}
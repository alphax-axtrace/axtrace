/* ======================================================================
   src/app/api/scheduler/master/route.ts

   PURPOSE
   ----------------------------------------------------------------------
   Scheduler master data endpoint for Scheduler Admin.

   This route supports:
   - demo tenant → demo master data
   - real tenant → real master data directly from AX_SCHEDULER_MASTER

   Returned payload shape:
   {
     ok: true,
     tenant_id: "infinix",
     payload: {
       restaurants: [...],
       workers: [...],
       availability: [...],
       shift_requirements: [...]
     }
   }

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-09
   - ✅ ADD: /api/scheduler/master endpoint
   - ✅ ADD: direct DynamoDB read from AX_SCHEDULER_MASTER
   - ✅ ADD: normalize RESTAURANT / WORKER / AVAILABILITY / SHIFT_REQUIREMENT
   - ✅ KEEP: tenant-driven query model using pk = TENANT#<tenant>
   - ✅ KEEP: additive MVP-safe structure for admin master data display

   2026-03-10
   - ✅ ADD: demo tenant path for Scheduler Admin MVP
   - ✅ UPDATE: tenant=demo now returns demo master data
   
   2026-03-16
   - ✅ ADD: support DynamoDB typed master-data parsing from staging table
   - ✅ FIX: uppercase TENANT#<ID> pk lookup for real tenant staging data
   - ✅ ADD: FT default availability fallback for master payload when no AVAILABILITY rows exist
   - ✅ ADD: support schedule_date-driven weekly fallback availability generation
   - ✅ ADD: default shift requirement fallback for master payload when no SHIFT_REQUIREMENT rows exist
   - ✅ ADD: fallback creates 3 standard daily shifts per outlet across selected week
   - ✅ ADD: merge duplicate shift requirements by outlet + date + shift + skill
   - ✅ FIX: requirement headcount now aggregates into a single row per shift
   ====================================================================== */

import { NextResponse } from "next/server";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
    DynamoDBDocumentClient,
    QueryCommand,
} from "@aws-sdk/lib-dynamodb";
import {
    workers as demoWorkers,
    outlets as demoOutlets,
    contract_requirements as demoContractRequirements,
} from "@/components/scheduler/demo/schedulerDemoData";

type MasterRestaurant = {
    restaurant_id: string;
    name: string;
    location: string;
    priority: string;
    active: boolean;
};

type MasterWorker = {
    worker_id: string;
    name: string;
    worker_type: string;
    skills: string[];
    preferred_locations: string[];
    phone: string;
    active: boolean;

    worker_code?: string;
    employer?: string;
    permit_type?: string;
    payment_type?: string;
    remark?: string;
    worker_display_label?: string;
};

type MasterAvailability = {
    worker_id: string;
    date: string;
    available: boolean;
    preferred_shift: string;
};

type MasterShiftRequirement = {
    restaurant_id: string;
    date: string;
    shift: string;
    required_workers: number;
    required_skill: string;
};

type MasterPayload = {
    restaurants: MasterRestaurant[];
    workers: MasterWorker[];
    availability: MasterAvailability[];
    shift_requirements: MasterShiftRequirement[];
};

type MasterApiResponse = {
    ok: boolean;
    tenant_id?: string;
    payload?: MasterPayload;
    reason?: string;
};

function getMasterTableByTenant(tenantId: string): string {
    const normalizedTenantId = tenantId.trim().toLowerCase();

    if (normalizedTenantId === "infinix") {
        return "AX_SCHEDULER_MASTER_STAGING";
    }

    return process.env.AX_SCHEDULER_MASTER_TABLE || "AX_SCHEDULER_MASTER";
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
            return s === "true" || s === "1" || s === "yes" || s === "y";
        }
    }

    if (typeof v === "string") {
        const s = v.trim().toLowerCase();
        return s === "true" || s === "1" || s === "yes" || s === "y";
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
        return v
            .map((x) => asString(x))
            .filter(Boolean);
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

function splitCsvLocations(input: string): string[] {
    return input
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean);
}

function buildDefaultFTAvailability(
    workers: MasterWorker[],
    scheduleDate: string
): MasterAvailability[] {
    const weekDates = getWeekDatesFromAnchor(scheduleDate);
    const result: MasterAvailability[] = [];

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
    restaurants: MasterRestaurant[];
    scheduleDate: string;
}): MasterShiftRequirement[] {
    const { restaurants, scheduleDate } = args;
    const weekDates = getWeekDatesFromAnchor(scheduleDate);

    const defaultShifts = [
        { shift: "10:00-14:00", required_workers: 1, required_skill: "" },
        { shift: "14:00-18:00", required_workers: 1, required_skill: "" },
        { shift: "18:00-22:00", required_workers: 1, required_skill: "" },
    ];

    const result: MasterShiftRequirement[] = [];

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
    rows: MasterShiftRequirement[]
): MasterShiftRequirement[] {
    const grouped = new Map<string, MasterShiftRequirement>();

    for (const row of rows) {
        const restaurantId = asString(row.restaurant_id);
        const date = asString(row.date);
        const shift = asString(row.shift);
        const requiredSkill = asString(row.required_skill);

        if (!restaurantId || !date || !shift) {
            continue;
        }

        const key = [restaurantId, date, shift, requiredSkill].join("||");
        const existing = grouped.get(key);

        if (!existing) {
            grouped.set(key, {
                restaurant_id: restaurantId,
                date,
                shift,
                required_workers: Number(row.required_workers || 0),
                required_skill: requiredSkill,
            });
            continue;
        }

        existing.required_workers += Number(row.required_workers || 0);
    }

    return Array.from(grouped.values()).sort((a, b) => {
        const dateCompare = a.date.localeCompare(b.date);
        if (dateCompare !== 0) return dateCompare;

        const restaurantCompare = a.restaurant_id.localeCompare(b.restaurant_id);
        if (restaurantCompare !== 0) return restaurantCompare;

        return a.shift.localeCompare(b.shift);
    });
}

function buildDemoMasterPayload(): MasterPayload {
    const restaurants: MasterRestaurant[] = demoOutlets.map((item) => ({
        restaurant_id: asString((item as { id?: string }).id),
        name: asString((item as { name?: string }).name),
        location: asString((item as { zone?: string }).zone),
        priority: "",
        active: true,
    }));

    const workers: MasterWorker[] = demoWorkers.map((item, index) => {
        const workerType = asString((item as { type?: string }).type);
        const name = asString((item as { name?: string }).name);
        const preferredLocations = splitCsvLocations(
            asString((item as { home_zone?: string }).home_zone)
        );

        return {
            worker_id: asString((item as { id?: string }).id),
            worker_code: `W${String(index + 1).padStart(6, "0")}`,
            name,
            worker_type: workerType,
            skills: [],
            preferred_locations: preferredLocations,
            phone: "",
            active: true,
            employer: "",
            permit_type: "",
            payment_type: "",
            remark: "",
            worker_display_label: [
                workerType.trim().toUpperCase(),
                name.trim().toUpperCase(),
                (preferredLocations[0] || "").trim().toUpperCase(),
            ].filter(Boolean).join(" - "),
        };
    });

    const availability: MasterAvailability[] = [];

    const shift_requirements: MasterShiftRequirement[] =
        demoContractRequirements.map((item) => {
            const start = asString((item as { start?: string }).start);
            const end = asString((item as { end?: string }).end);
            const combinedShift =
                start && end ? `${start}-${end}` : asString((item as { shift?: string }).shift);

            return {
                restaurant_id: asString((item as { outlet_id?: string }).outlet_id),
                date: String(item.dow ?? "").trim(),
                shift: combinedShift,
                required_workers: asNumber(
                    (item as { required_headcount?: number | string }).required_headcount
                ),
                required_skill: "",
            };
        });

    return {
        restaurants,
        workers,
        availability,
        shift_requirements,
    };
}

function getDdbClient() {
    return DynamoDBDocumentClient.from(new DynamoDBClient({}));
}

async function loadAllTenantItems(
    tenantId: string
): Promise<Record<string, unknown>[]> {
    const ddb = getDdbClient();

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

function normalizeMasterItems(items: Record<string, unknown>[]): MasterPayload {
    const restaurants: MasterRestaurant[] = [];
    const workers: MasterWorker[] = [];
    const availability: MasterAvailability[] = [];
    const shift_requirements: MasterShiftRequirement[] = [];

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

            const resolvedPreferredLocations =
                preferredLocations.length > 0
                    ? preferredLocations
                    : singlePreferredLocation
                        ? [singlePreferredLocation]
                        : [];

            const resolvedWorkerType =
                asString(item.worker_type) ||
                asString(item.employment_type) ||
                "part_time";

            const resolvedName =
                asString(item.worker_person_name) ||
                asString(item.name) ||
                asString(item.worker_name_cleaned) ||
                asString(item.worker_name_raw);

            const resolvedEmployer = asString(item.employer);
            const resolvedPermitType = asString(item.permit_type);
            const resolvedPaymentType = asString(item.payment_type);
            const resolvedRemark = asString(item.remark);
            const resolvedWorkerCode =
                asString(item.worker_code) ||
                asString(item.worker_no) ||
                asString(item.worker_number);

            const resolvedWorkerDisplayLabel =
                asString(item.worker_display_label) ||
                [
                    resolvedWorkerType.trim().toUpperCase(),
                    resolvedName.trim().toUpperCase(),
                    resolvedEmployer.trim().toUpperCase(),
                    resolvedPermitType.trim().toUpperCase(),
                    (resolvedPreferredLocations[0] || "").trim().toUpperCase(),
                    resolvedRemark.trim().toUpperCase(),
                ].filter(Boolean).join(" - ");

            workers.push({
                worker_id:
                    asString(item.worker_id) ||
                    asString(item.user_id) ||
                    asString(item.id),

                name: resolvedName,
                worker_type: resolvedWorkerType,
                skills: asStringArray(item.skills),
                preferred_locations: resolvedPreferredLocations,
                phone: asString(item.phone),
                active:
                    item.scheduler_eligible !== undefined
                        ? asBoolean(item.scheduler_eligible)
                        : item.active !== undefined
                            ? asBoolean(item.active)
                            : true,

                worker_code: resolvedWorkerCode,
                employer: resolvedEmployer,
                permit_type: resolvedPermitType,
                payment_type: resolvedPaymentType,
                remark: resolvedRemark,
                worker_display_label: resolvedWorkerDisplayLabel,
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

export async function GET(req: Request) {
    try {
        const url = new URL(req.url);
        const tenantId = (url.searchParams.get("tenant_id") || "")
            .trim()
            .toLowerCase();

        const scheduleDate = (url.searchParams.get("schedule_date") || "").trim();
        const resolvedScheduleDate = scheduleDate || formatIsoDate(new Date());

        if (!tenantId) {
            return NextResponse.json(
                {
                    ok: false,
                    reason: "tenant_id is required",
                } satisfies MasterApiResponse,
                { status: 400 }
            );
        }

        if (tenantId === "demo") {
            const payload = buildDemoMasterPayload();
            payload.shift_requirements = mergeShiftRequirements(payload.shift_requirements);

            return NextResponse.json({
                ok: true,
                tenant_id: tenantId,
                payload,
            } satisfies MasterApiResponse);
        }

        const masterTable = getMasterTableByTenant(tenantId);

        console.log("[scheduler/master] tenantId =", tenantId);
        console.log("[scheduler/master] MASTER_TABLE =", masterTable);

        const items = await loadAllTenantItems(tenantId);

        console.log("[scheduler/master] item count =", items.length);
        console.log("[scheduler/master] first 3 items =", items.slice(0, 3));

        console.log(
            "[scheduler/master] entity types =",
            Array.from(new Set(items.map((x) => asString(x.entity_type)).filter(Boolean))).sort()
        );

        const payload = normalizeMasterItems(items);

        console.log("[scheduler/master] restaurants =", payload.restaurants.length);
        console.log("[scheduler/master] workers =", payload.workers.length);
        console.log("[scheduler/master] availability =", payload.availability.length);
        console.log(
            "[scheduler/master] shift_requirements =",
            payload.shift_requirements.length
        );

        if (!payload.availability || payload.availability.length === 0) {
            console.log(
                "[scheduler/master] No availability found. Generating FT default availability."
            );

            payload.availability = buildDefaultFTAvailability(
                payload.workers,
                resolvedScheduleDate
            );

            console.log(
                "[scheduler/master] generated fallback availability =",
                payload.availability.length
            );
        }

        if (!payload.shift_requirements || payload.shift_requirements.length === 0) {
            console.log(
                "[scheduler/master] No shift requirements found. Generating default requirements."
            );

            payload.shift_requirements = buildDefaultShiftRequirements({
                restaurants: payload.restaurants,
                scheduleDate: resolvedScheduleDate,
            });

            console.log(
                "[scheduler/master] generated fallback shift requirements =",
                payload.shift_requirements.length
            );
        }

        payload.shift_requirements = mergeShiftRequirements(payload.shift_requirements);

        console.log(
            "[scheduler/master] merged shift_requirements =",
            payload.shift_requirements.length
        );

        return NextResponse.json({
            ok: true,
            tenant_id: tenantId,
            payload,
        } satisfies MasterApiResponse);
    } catch (err: unknown) {
        const message =
            err instanceof Error ? err.message : "Failed to load scheduler master data.";

        return NextResponse.json(
            {
                ok: false,
                reason: message,
            } satisfies MasterApiResponse,
            { status: 500 }
        );
    }
}